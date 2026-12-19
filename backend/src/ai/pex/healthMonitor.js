import prisma from '../../config/db.js';
import { getRedis } from '../../config/redis.js';
import { getAllSettings } from '../../services/settingsService.js';
import { createNotification } from '../../services/notificationService.js';
import { sendCrmMail } from '../../services/mailTransport.js';
import { alertsWritable, settingOn } from './alertStore.js';

const FAIL_THRESHOLD = 3;
const QUIET_MS = 15 * 60 * 1000;

export const healthControl = {
  overrides: null,
};

export const platformMailLog = [];

function plainSignal(signal) {
  if (signal === 'redis') return 'Saved updates are delayed.';
  if (signal === 'calling') return 'Calling needs attention.';
  if (signal === 'webhooks') return 'New enquiries are not arriving normally.';
  return 'A workspace service needs attention.';
}

async function sampleSignals(companyId) {
  if (healthControl.overrides) {
    return healthControl.overrides.map((row) => ({ ...row }));
  }
  const samples = [];
  try {
    await prisma.$queryRaw`SELECT 1`;
    samples.push({ signal: 'database', ok: true, severity: 'critical' });
  } catch {
    samples.push({ signal: 'database', ok: false, severity: 'critical' });
  }

  const redis = getRedis();
  if (redis) {
    try {
      const pong = await redis.ping();
      samples.push({ signal: 'redis', ok: pong === 'PONG', severity: 'warning' });
    } catch {
      samples.push({ signal: 'redis', ok: false, severity: 'warning' });
    }
  }

  const ivr = await prisma.iVRIntegration.findUnique({
    where: { companyId },
    select: { status: true },
  });
  if (ivr) {
    samples.push({
      signal: 'calling',
      ok: ivr.status !== 'ERROR',
      severity: ivr.status === 'ERROR' ? 'critical' : 'warning',
    });
  }

  const since = new Date(Date.now() - 10 * 60 * 1000);
  const failed = await prisma.webhookLog.count({
    where: { companyId, createdAt: { gte: since }, status: { in: ['FAILED', 'ERROR', 'failed'] } },
  });
  samples.push({ signal: 'webhooks', ok: failed < 3, severity: 'warning' });
  return samples;
}

async function notifyCompany(companyId, incident, resolved) {
  const settings = await getAllSettings(companyId);
  if (!settingOn(settings.alert_system_problems, true)) return;
  const roles =
    incident.severity === 'critical' || resolved ? ['SUPER_ADMIN', 'MANAGER'] : ['SUPER_ADMIN'];
  const users = await prisma.user.findMany({
    where: { companyId, status: 'ACTIVE', role: { in: roles } },
    select: { id: true },
  });
  const title = resolved ? 'Problem resolved' : 'System problem';
  const message = resolved
    ? `${plainSignal(incident.signal)} This is resolved.`
    : plainSignal(incident.signal);
  for (const user of users) {
    await createNotification({
      userId: user.id,
      type: 'SYSTEM_INCIDENT',
      title,
      message,
    });
  }
}

async function emailPlatform(companyId, incident, resolved) {
  const { env } = await import('../../config/env.js');
  const to = String(env.platformAlertEmail || 'infopexbit@gmail.com').trim();
  const subject = resolved ? 'Pexbit incident resolved' : 'Pexbit incident open';
  const text = [
    `Company: ${companyId}`,
    `Signal: ${incident.signal}`,
    `Severity: ${incident.severity}`,
    `Status: ${resolved ? 'resolved' : 'open'}`,
    `Failures: ${incident.failCount}`,
  ].join('\n');
  if (process.env.NODE_ENV === 'test') {
    platformMailLog.push({ to, subject, text });
    return;
  }
  try {
    await sendCrmMail({ to, subject, text, html: `<pre>${text}</pre>` });
  } catch {
    /* mail is best-effort; customer CRM must keep running */
  }
}

export async function runHealthPass(companyId) {
  if (!(await alertsWritable()) || !companyId) return [];
  const samples = await sampleSignals(companyId);
  const changed = [];
  for (const sample of samples) {
    const open = await prisma.pexIncident.findFirst({
      where: { companyId, signal: sample.signal, status: 'OPEN' },
    });
    const lastResolved = await prisma.pexIncident.findFirst({
      where: { companyId, signal: sample.signal, status: 'RESOLVED' },
      orderBy: { resolvedAt: 'desc' },
    });
    if (sample.ok) {
      if (open) {
        const resolved = await prisma.pexIncident.update({
          where: { id: open.id },
          data: {
            status: 'RESOLVED',
            resolvedAt: new Date(),
            quietUntil: new Date(Date.now() + QUIET_MS),
            failCount: 0,
          },
        });
        await notifyCompany(companyId, resolved, true);
        await emailPlatform(companyId, resolved, true);
        changed.push(resolved);
      } else if (lastResolved && lastResolved.failCount > 0) {
        await prisma.pexIncident.update({
          where: { id: lastResolved.id },
          data: { failCount: 0 },
        });
      } else {
        const tracking = await prisma.pexIncident.findFirst({
          where: { companyId, signal: sample.signal, status: 'WATCH' },
        });
        if (tracking) {
          await prisma.pexIncident.update({
            where: { id: tracking.id },
            data: { failCount: 0, status: 'RESOLVED', resolvedAt: new Date() },
          });
        }
      }
      continue;
    }

    if (open) {
      const updated = await prisma.pexIncident.update({
        where: { id: open.id },
        data: { failCount: open.failCount + 1, severity: sample.severity },
      });
      changed.push(updated);
      continue;
    }

    if (lastResolved?.quietUntil && lastResolved.quietUntil > new Date()) continue;

    const watch = await prisma.pexIncident.findFirst({
      where: { companyId, signal: sample.signal, status: 'WATCH' },
    });
    const failCount = (watch?.failCount || 0) + 1;
    if (failCount < FAIL_THRESHOLD) {
      if (watch) {
        await prisma.pexIncident.update({
          where: { id: watch.id },
          data: { failCount, severity: sample.severity },
        });
      } else {
        await prisma.pexIncident.create({
          data: {
            companyId,
            signal: sample.signal,
            severity: sample.severity,
            status: 'WATCH',
            failCount,
            title: 'Watching',
            message: plainSignal(sample.signal),
          },
        });
      }
      continue;
    }

    const incident = watch
      ? await prisma.pexIncident.update({
          where: { id: watch.id },
          data: {
            status: 'OPEN',
            failCount,
            severity: sample.severity,
            title: 'System problem',
            message: plainSignal(sample.signal),
            openedAt: new Date(),
          },
        })
      : await prisma.pexIncident.create({
          data: {
            companyId,
            signal: sample.signal,
            severity: sample.severity,
            status: 'OPEN',
            failCount,
            title: 'System problem',
            message: plainSignal(sample.signal),
          },
        });
    await notifyCompany(companyId, incident, false);
    await emailPlatform(companyId, incident, false);
    changed.push(incident);
  }
  return changed;
}

export async function runHealthPassAll() {
  if (!(await alertsWritable())) return;
  const companies = await prisma.company.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true },
    take: 200,
  });
  for (const company of companies) {
    await runHealthPass(company.id);
  }
}

export async function workspaceSystemStatus(companyId) {
  const fallback = {
    ok: true,
    label: 'All clear',
    problem: 'No. Everything looks normal.',
  };
  try {
    if (!(await (await import('./alertStore.js')).alertTablesReady())) return fallback;
    const open = await prisma.pexIncident.findMany({
      where: { companyId, status: 'OPEN' },
      select: { signal: true, severity: true, message: true },
    });
    if (!open.length) return fallback;
    return {
      ok: false,
      label: open.some((row) => row.severity === 'critical') ? 'Needs attention' : 'Issue open',
      problem: `Yes. ${open.map((row) => row.message).join(' ')}`,
      incidents: open.map((row) => ({ signal: row.signal, severity: row.severity })),
    };
  } catch {
    return fallback;
  }
}
