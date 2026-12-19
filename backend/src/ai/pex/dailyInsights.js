import prisma from '../../config/db.js';
import { canAccessAI } from '../../utils/moduleAccess.js';
import { getAllSettings } from '../../services/settingsService.js';
import { createNotification } from '../../services/notificationService.js';
import { planHasEmailAlerts } from '../../constants/planFeatures.js';
import { alertsWritable, settingOn } from './alertStore.js';

export function kolkataParts(now = new Date()) {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((part) => [part.type, part.value]));
  return {
    dayKey: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
}

function dayBounds(dayKey) {
  const from = new Date(`${dayKey}T00:00:00+05:30`);
  const to = new Date(from.getTime() + 24 * 60 * 60 * 1000);
  return { from, to };
}

function insightCopy(language, stats) {
  const line = `Missed calls ${stats.missed}. Follow-ups due ${stats.followUps}. New customers ${stats.newLeads}. Converted ${stats.converted}.`;
  if (language === 'hi') {
    return {
      title: 'आज एक नज़र में',
      message: `मिस्ड कॉल ${stats.missed}। फॉलो-अप ${stats.followUps}। नए ग्राहक ${stats.newLeads}। कन्वर्ट ${stats.converted}।`,
    };
  }
  if (language === 'hinglish') {
    return {
      title: 'Aaj ek nazar mein',
      message: `Missed calls ${stats.missed}. Follow-ups ${stats.followUps}. Naye customers ${stats.newLeads}. Converted ${stats.converted}.`,
    };
  }
  return { title: 'Today at a glance', message: line };
}

async function statsForUser(companyId, user) {
  const { dayKey } = kolkataParts();
  const { from, to } = dayBounds(dayKey);
  const self = user.role === 'SALES_EMPLOYEE';
  const leadWhere = {
    companyId,
    deletedAt: null,
    createdAt: { gte: from, lt: to },
    ...(self ? { assignedToId: user.id } : {}),
  };
  const [missed, followUps, newLeads, converted] = await Promise.all([
    prisma.callLog.count({
      where: {
        companyId,
        deletedAt: null,
        callStartTime: { gte: from, lt: to },
        OR: [{ callType: 'MISSED' }, { callStatus: 'MISSED' }],
        ...(self ? { employeeId: user.id } : {}),
      },
    }),
    prisma.followUp.count({
      where: {
        deletedAt: null,
        isCompleted: false,
        scheduledAt: { gte: from, lt: to },
        lead: { companyId, deletedAt: null, ...(self ? { assignedToId: user.id } : {}) },
        ...(self ? { employeeId: user.id } : {}),
      },
    }),
    prisma.lead.count({ where: leadWhere }),
    prisma.lead.count({
      where: {
        companyId,
        deletedAt: null,
        status: 'CONVERTED',
        updatedAt: { gte: from, lt: to },
        ...(self ? { assignedToId: user.id } : {}),
      },
    }),
  ]);
  return { missed, followUps, newLeads, converted };
}

export async function runDailyInsights({ now = new Date(), force = false } = {}) {
  if (!(await alertsWritable())) return { sent: 0 };
  const { dayKey, hour } = kolkataParts(now);
  if (!force && hour < 9) return { sent: 0, skipped: 'before-9' };
  if (!force && hour > 9) return { sent: 0, skipped: 'window-closed' };

  const companies = await prisma.company.findMany({
    where: { status: 'ACTIVE' },
    include: { subscription: true },
    take: 200,
  });
  let sent = 0;
  for (const company of companies) {
    if (!canAccessAI(company)) continue;
    const settings = await getAllSettings(company.id);
    if (!settingOn(settings.alert_daily_summary, true)) continue;
    const users = await prisma.user.findMany({
      where: { companyId: company.id, status: 'ACTIVE' },
      select: { id: true, role: true },
    });
    for (const user of users) {
      const pref = await prisma.pexUserAlertPref.findUnique({ where: { userId: user.id } });
      if (pref && pref.dailySummary === false) continue;
      const already = await prisma.pexDailyInsightSend.findUnique({
        where: { userId_dayKey: { userId: user.id, dayKey } },
      });
      if (already) continue;
      const stats = await statsForUser(company.id, user);
      if (!stats.missed && !stats.followUps && !stats.newLeads && !stats.converted) continue;
      let language = 'en';
      try {
        const aiPref = await prisma.aiUserPreference.findUnique({
          where: { userId_companyId: { userId: user.id, companyId: company.id } },
          select: { language: true },
        });
        language = aiPref?.language || 'en';
      } catch {
        language = 'en';
      }
      const copy = insightCopy(language, stats);
      await createNotification({
        userId: user.id,
        type: 'DAILY_INSIGHT',
        title: copy.title,
        message: copy.message,
        emailFrom: planHasEmailAlerts(company.plan)
          ? { id: user.id, name: 'Pexbit CRM', role: 'SUPER_ADMIN' }
          : null,
      });
      await prisma.pexDailyInsightSend.create({
        data: { companyId: company.id, userId: user.id, dayKey },
      });
      sent += 1;
    }
  }
  return { sent, dayKey };
}

export async function saveUserDailyPref(user, dailySummary) {
  if (!(await alertsWritable())) return { dailySummary: dailySummary !== false };
  const row = await prisma.pexUserAlertPref.upsert({
    where: { userId: user.id },
    update: { dailySummary: dailySummary !== false },
    create: {
      userId: user.id,
      companyId: user.companyId,
      dailySummary: dailySummary !== false,
    },
  });
  return { dailySummary: row.dailySummary };
}
