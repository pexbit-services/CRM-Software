import prisma from '../../config/db.js';
import { canAccessAI } from '../../utils/moduleAccess.js';
import { getAllSettings } from '../../services/settingsService.js';
import { createNotification } from '../../services/notificationService.js';
import { planHasEmailAlerts } from '../../constants/planFeatures.js';
import { alertsWritable, phoneKey, settingOn } from './alertStore.js';

const FAIL =
  'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).';

function isMissed(call) {
  return call?.callType === 'MISSED' || call?.callStatus === 'MISSED';
}

function copyFor(language, { ai, name, phone, count, escalated }) {
  const who = name || phone || 'Unknown number';
  const times = count > 1 ? ` (${count} missed calls)` : '';
  const next = ai ? ' Next step: call them back.' : '';
  const label = ai ? 'Pex AI: ' : '';
  if (language === 'hi') {
    return {
      title: escalated ? `${label}मिस्ड कॉल अभी नहीं लौटाई गई` : `${label}मिस्ड कॉल`,
      message: `${who} की कॉल मिस हुई${times}.${next}`,
    };
  }
  if (language === 'hinglish') {
    return {
      title: escalated ? `${label}Missed call abhi return nahi hui` : `${label}Missed call`,
      message: `${who} ki call miss hui${times}.${next}`,
    };
  }
  return {
    title: escalated ? `${label}Missed call still not returned` : `${label}Missed call`,
    message: `${who} missed a call${times}.${next}`,
  };
}

async function languageFor(userId, companyId) {
  try {
    const pref = await prisma.aiUserPreference.findUnique({
      where: { userId_companyId: { userId, companyId } },
      select: { language: true },
    });
    return pref?.language || 'en';
  } catch {
    return 'en';
  }
}

async function companyContext(companyId) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { subscription: true },
  });
  const settings = await getAllSettings(companyId);
  return {
    company,
    ai: canAccessAI(company),
    alertsOn: settingOn(settings.alert_missed_calls, true),
    escalateMinutes: Math.max(
      1,
      parseInt(settings.alert_missed_escalate_minutes || '15', 10) || 15
    ),
    email: planHasEmailAlerts(company?.plan),
  };
}

async function managersAndAdmin(companyId) {
  return prisma.user.findMany({
    where: { companyId, status: 'ACTIVE', role: { in: ['SUPER_ADMIN', 'MANAGER'] } },
    select: { id: true, name: true, role: true },
  });
}

async function escalationRecipients(companyId, ownerId) {
  if (!ownerId) return managersAndAdmin(companyId);
  const memberships = await prisma.teamMember.findMany({
    where: { userId: ownerId, team: { companyId } },
    select: { teamId: true },
  });
  const teamIds = memberships.map((row) => row.teamId);
  if (teamIds.length) {
    const leaders = await prisma.user.findMany({
      where: {
        companyId,
        status: 'ACTIVE',
        designation: { in: ['TEAM_LEADER', 'MANAGER'] },
        id: { not: ownerId },
        teamMemberships: { some: { teamId: { in: teamIds } } },
      },
      select: { id: true, name: true, role: true },
    });
    if (leaders.length) return leaders;
  }
  return managersAndAdmin(companyId);
}

async function notifyUsers({ companyId, users, alert, lead, phone, ai, escalated, email }) {
  const ids = Array.isArray(alert.notificationIds) ? [...alert.notificationIds] : [];
  for (const user of users) {
    const language = await languageFor(user.id, companyId);
    const copy = copyFor(language, {
      ai,
      name: lead?.customerName,
      phone,
      count: alert.missCount,
      escalated,
    });
    const existingId = ids.find((row) => row.userId === user.id)?.id;
    if (existingId) {
      await prisma.notification.updateMany({
        where: { id: existingId, userId: user.id },
        data: {
          title: copy.title,
          message: copy.message,
          isRead: false,
          createdAt: new Date(),
          callId: alert.callId,
          leadId: lead?.id || null,
        },
      });
      continue;
    }
    const created = await createNotification({
      userId: user.id,
      type: 'MISSED_CALL',
      title: copy.title,
      message: copy.message,
      leadId: lead?.id || null,
      callId: alert.callId,
      emailFrom: email ? { id: user.id, name: 'Pexbit CRM', role: 'SUPER_ADMIN' } : null,
    });
    ids.push({ userId: user.id, id: created.id });
  }
  return ids;
}

export async function recordMissedCall(companyId, callLog) {
  if (!(await alertsWritable()) || !callLog) return null;
  const ctx = await companyContext(companyId);
  if (!ctx.alertsOn) return null;
  const key = phoneKey(callLog.customerPhone) || `call:${callLog.id}`;
  const lead = callLog.leadId
    ? await prisma.lead.findFirst({
        where: { id: callLog.leadId, companyId, deletedAt: null },
        select: { id: true, customerName: true, assignedToId: true, phone: true },
      })
    : null;
  const ownerId = lead?.assignedToId || callLog.employeeId || null;
  const open = await prisma.pexMissedCallAlert.findFirst({
    where: { companyId, phoneKey: key, status: 'OPEN' },
  });
  const recipients = ownerId
    ? await prisma.user.findMany({
        where: { id: ownerId, companyId, status: 'ACTIVE' },
        select: { id: true, name: true, role: true },
      })
    : await managersAndAdmin(companyId);

  let alert = open;
  if (open) {
    alert = await prisma.pexMissedCallAlert.update({
      where: { id: open.id },
      data: {
        missCount: open.missCount + 1,
        callId: callLog.id,
        leadId: lead?.id || open.leadId,
        lastMissedAt: callLog.callStartTime || new Date(),
      },
    });
  } else {
    alert = await prisma.pexMissedCallAlert.create({
      data: {
        companyId,
        phoneKey: key,
        leadId: lead?.id || null,
        callId: callLog.id,
        ownerId,
        missCount: 1,
        status: 'OPEN',
        notificationIds: [],
        lastMissedAt: callLog.callStartTime || new Date(),
      },
    });
  }

  const notificationIds = await notifyUsers({
    companyId,
    users: recipients,
    alert,
    lead,
    phone: callLog.customerPhone,
    ai: ctx.ai,
    escalated: false,
    email: ctx.email,
  });
  return prisma.pexMissedCallAlert.update({
    where: { id: alert.id },
    data: { notificationIds },
  });
}

export async function resolveReturnedCall(companyId, callLog) {
  if (!(await alertsWritable()) || !callLog) return;
  if (callLog.callStatus !== 'ANSWERED') return;
  const key = phoneKey(callLog.customerPhone);
  const open = await prisma.pexMissedCallAlert.findMany({
    where: {
      companyId,
      status: 'OPEN',
      OR: [
        ...(key ? [{ phoneKey: key }] : []),
        ...(callLog.leadId ? [{ leadId: callLog.leadId }] : []),
      ],
    },
  });
  for (const alert of open) {
    if (alert.lastMissedAt && callLog.callStartTime && callLog.callStartTime < alert.lastMissedAt) {
      continue;
    }
    await prisma.pexMissedCallAlert.update({
      where: { id: alert.id },
      data: { status: 'RESOLVED', resolvedAt: new Date() },
    });
  }
}

export async function onNormalizedCallSaved(companyId, callLog) {
  if (!callLog) return;
  if (isMissed(callLog)) await recordMissedCall(companyId, callLog);
  else await resolveReturnedCall(companyId, callLog);
}

export async function escalateOpenMissedCalls(now = new Date()) {
  if (!(await alertsWritable())) return 0;
  const open = await prisma.pexMissedCallAlert.findMany({
    where: { status: 'OPEN', escalatedAt: null },
    take: 50,
  });
  let count = 0;
  for (const alert of open) {
    const ctx = await companyContext(alert.companyId);
    if (!ctx.alertsOn) continue;
    const ageMs = now.getTime() - new Date(alert.lastMissedAt).getTime();
    if (ageMs < ctx.escalateMinutes * 60 * 1000) continue;
    const lead = alert.leadId
      ? await prisma.lead.findFirst({
          where: { id: alert.leadId, companyId: alert.companyId },
          select: { id: true, customerName: true, phone: true },
        })
      : null;
    const users = await escalationRecipients(alert.companyId, alert.ownerId);
    const notificationIds = await notifyUsers({
      companyId: alert.companyId,
      users,
      alert,
      lead,
      phone: lead?.phone,
      ai: ctx.ai,
      escalated: true,
      email: ctx.email,
    });
    await prisma.pexMissedCallAlert.update({
      where: { id: alert.id },
      data: { escalatedAt: now, notificationIds },
    });
    count += 1;
  }
  return count;
}

export async function markMissedAlertHandled(user, notificationId) {
  if (!(await alertsWritable())) {
    const err = new Error(FAIL);
    err.statusCode = 503;
    throw err;
  }
  const notification = await prisma.notification.findFirst({
    where: { id: notificationId, userId: user.id, type: 'MISSED_CALL' },
  });
  if (!notification) {
    const err = new Error(FAIL);
    err.statusCode = 404;
    throw err;
  }
  const alert = await prisma.pexMissedCallAlert.findFirst({
    where: {
      companyId: user.companyId,
      status: 'OPEN',
      OR: [
        ...(notification.callId ? [{ callId: notification.callId }] : []),
        ...(notification.leadId ? [{ leadId: notification.leadId }] : []),
      ],
    },
  });
  if (alert) {
    await prisma.pexMissedCallAlert.update({
      where: { id: alert.id },
      data: { status: 'RESOLVED', resolvedAt: new Date(), resolvedById: user.id },
    });
  }
  await prisma.notification.update({
    where: { id: notification.id },
    data: { isRead: true },
  });
  return { handled: true };
}

export async function countUnreturnedMisses(companyId, { userIds } = {}) {
  if (!(await alertTablesSafe())) return null;
  try {
    const where = { companyId, status: 'OPEN' };
    if (Array.isArray(userIds)) where.ownerId = { in: userIds };
    return prisma.pexMissedCallAlert.count({ where });
  } catch {
    return null;
  }
}

async function alertTablesSafe() {
  try {
    return await (await import('./alertStore.js')).alertTablesReady();
  } catch {
    return false;
  }
}

export async function missedCallWasReturned(call) {
  if (!call) return false;
  const key = phoneKey(call.customerPhone);
  const later = await prisma.callLog.findFirst({
    where: {
      companyId: call.companyId,
      deletedAt: null,
      callStatus: 'ANSWERED',
      callStartTime: { gt: call.callStartTime },
      OR: [
        ...(call.leadId ? [{ leadId: call.leadId }] : []),
        ...(key ? [{ customerPhone: { contains: key } }] : []),
      ],
    },
    select: { id: true },
  });
  return Boolean(later);
}

export async function enrichMissedNotifications(notifications) {
  const leadIds = [
    ...new Set(
      (notifications || []).filter((n) => n.type === 'MISSED_CALL' && n.leadId).map((n) => n.leadId)
    ),
  ];
  const leads = leadIds.length
    ? await prisma.lead.findMany({
        where: { id: { in: leadIds } },
        select: { id: true, phone: true },
      })
    : [];
  const phoneByLead = new Map(leads.map((lead) => [lead.id, lead.phone]));
  let openCallIds = new Set();
  try {
    if (await alertTablesSafe()) {
      const callIds = notifications
        .filter((n) => n.type === 'MISSED_CALL' && n.callId)
        .map((n) => n.callId);
      if (callIds.length) {
        const open = await prisma.pexMissedCallAlert.findMany({
          where: { status: 'OPEN', callId: { in: callIds } },
          select: { callId: true, leadId: true },
        });
        openCallIds = new Set(open.map((row) => row.callId));
        const openLeads = new Set(open.map((row) => row.leadId).filter(Boolean));
        return notifications.map((n) =>
          n.type === 'MISSED_CALL'
            ? {
                ...n,
                callPhone: phoneByLead.get(n.leadId) || null,
                handled: !(openCallIds.has(n.callId) || (n.leadId && openLeads.has(n.leadId))),
              }
            : n
        );
      }
    }
  } catch {
    /* live DB may not have alert tables */
  }
  return notifications.map((n) =>
    n.type === 'MISSED_CALL'
      ? { ...n, callPhone: phoneByLead.get(n.leadId) || null, handled: false }
      : n
  );
}
