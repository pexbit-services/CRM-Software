import { describe, it, expect, beforeEach } from 'vitest';
import prisma from '../../src/config/db.js';
import { seedTenant } from '../helpers/session.js';
import { createLeadFactory } from '../factories/leadFactory.js';
import { upsertNormalizedCall } from '../../src/services/callUpsertService.js';
import { escalateOpenMissedCalls } from '../../src/ai/pex/missedCallAlerts.js';
import { healthControl, platformMailLog, runHealthPass } from '../../src/ai/pex/healthMonitor.js';
import { runDailyInsights, saveUserDailyPref } from '../../src/ai/pex/dailyInsights.js';
import { refreshShadowScores, visibleLeadScore } from '../../src/ai/pex/shadowScore.js';
import { computeLeadScore } from '../../src/ai/pex/leadScore.js';
import { runTool } from '../../src/ai/pex/tools.js';
import { resolveAiScope } from '../../src/ai/pex/scope.js';
import { api, authHeader } from '../helpers/http.js';
import { resetAlertTableCache } from '../../src/ai/pex/alertStore.js';
import { upsertSettings } from '../../src/services/settingsService.js';

async function missedCall(companyId, lead, externalCallId) {
  return upsertNormalizedCall(companyId, {
    externalCallId,
    customerPhone: lead.phone,
    leadId: lead.id,
    employeeId: lead.assignedToId,
    status: 'MISSED',
    callType: 'MISSED',
    direction: 'INBOUND',
    startedAt: new Date().toISOString(),
  });
}

describe('Pex missed calls, incidents, insights, shadow scores', () => {
  beforeEach(() => {
    resetAlertTableCache();
    healthControl.overrides = null;
    platformMailLog.length = 0;
  });

  it('creates one missed-call alert, updates the count, and resolves when returned', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN', 'SALES_EXECUTIVE']);
    const lead = await createLeadFactory(tenant.company.id, {
      customerName: 'Missed Customer',
      assignedToId: tenant.users.SALES_EXECUTIVE.id,
    });
    await missedCall(tenant.company.id, lead, 'miss-1');
    await missedCall(tenant.company.id, lead, 'miss-2');

    const alerts = await prisma.pexMissedCallAlert.findMany({
      where: { companyId: tenant.company.id },
    });
    expect(alerts).toHaveLength(1);
    expect(alerts[0].missCount).toBe(2);
    expect(alerts[0].status).toBe('OPEN');

    const notes = await prisma.notification.findMany({
      where: { userId: tenant.users.SALES_EXECUTIVE.id, type: 'MISSED_CALL' },
    });
    expect(notes).toHaveLength(1);
    expect(notes[0].message).toMatch(/2 missed calls/);
    expect(notes[0].title).not.toMatch(/Pex AI/);

    const listed = await api()
      .get('/api/notifications')
      .set(authHeader(tenant.tokens.SALES_EXECUTIVE));
    const row = listed.body.data.find((item) => item.type === 'MISSED_CALL');
    expect(row.callPhone).toBeTruthy();
    expect(row.path).toContain(lead.id);

    await upsertNormalizedCall(tenant.company.id, {
      externalCallId: 'return-1',
      customerPhone: lead.phone,
      leadId: lead.id,
      employeeId: lead.assignedToId,
      status: 'ANSWERED',
      direction: 'OUTBOUND',
      startedAt: new Date(Date.now() + 1000).toISOString(),
    });
    const resolved = await prisma.pexMissedCallAlert.findFirst({
      where: { companyId: tenant.company.id },
    });
    expect(resolved.status).toBe('RESOLVED');
  });

  it('labels AI company alerts, respects the toggle, escalates, and stays inside the company', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN', 'MANAGER', 'SALES_EXECUTIVE'], {
      company: { modules: ['LEADS', 'AI'] },
    });
    const other = await seedTenant(['SUPER_ADMIN']);
    const lead = await createLeadFactory(tenant.company.id, {
      customerName: 'Owner Customer',
      assignedToId: tenant.users.SALES_EXECUTIVE.id,
    });
    await missedCall(tenant.company.id, lead, 'ai-miss-1');
    const note = await prisma.notification.findFirst({
      where: { userId: tenant.users.SALES_EXECUTIVE.id, type: 'MISSED_CALL' },
    });
    expect(note.title).toMatch(/Pex AI/);
    expect(note.message).toMatch(/Next step/);

    await prisma.pexMissedCallAlert.updateMany({
      where: { companyId: tenant.company.id },
      data: { lastMissedAt: new Date(Date.now() - 16 * 60 * 1000) },
    });
    await escalateOpenMissedCalls(new Date());
    const managerNote = await prisma.notification.findFirst({
      where: { userId: tenant.users.MANAGER.id, type: 'MISSED_CALL' },
    });
    expect(managerNote).toBeTruthy();

    await upsertSettings(tenant.company.id, { alert_missed_calls: 'false' });
    const before = await prisma.notification.count({
      where: { userId: tenant.users.SALES_EXECUTIVE.id, type: 'MISSED_CALL' },
    });
    await missedCall(tenant.company.id, lead, 'ai-miss-off');
    const after = await prisma.notification.count({
      where: { userId: tenant.users.SALES_EXECUTIVE.id, type: 'MISSED_CALL' },
    });
    expect(after).toBe(before);

    const foreign = await prisma.pexMissedCallAlert.count({ where: { companyId: other.company.id } });
    expect(foreign).toBe(0);
  });

  it('does not open an incident on one blip and emails only the platform catcher', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN', 'MANAGER']);
    healthControl.overrides = [{ signal: 'calling', ok: false, severity: 'critical' }];
    await runHealthPass(tenant.company.id);
    expect(
      await prisma.pexIncident.count({ where: { companyId: tenant.company.id, status: 'OPEN' } })
    ).toBe(0);

    healthControl.overrides = [{ signal: 'calling', ok: true, severity: 'critical' }];
    await runHealthPass(tenant.company.id);

    healthControl.overrides = [{ signal: 'calling', ok: false, severity: 'critical' }];
    await runHealthPass(tenant.company.id);
    await runHealthPass(tenant.company.id);
    await runHealthPass(tenant.company.id);
    const open = await prisma.pexIncident.findFirst({
      where: { companyId: tenant.company.id, status: 'OPEN' },
    });
    expect(open).toBeTruthy();
    expect(platformMailLog.length).toBeGreaterThan(0);
    expect(platformMailLog[0].to).toBe('infopexbit@gmail.com');
    expect(platformMailLog[0].text).not.toMatch(/Missed Customer|@pexbit\.test/);

    const status = await api()
      .get('/api/notifications/system-status')
      .set(authHeader(tenant.tokens.SUPER_ADMIN));
    expect(status.body.data.ok).toBe(false);

    await upsertSettings(tenant.company.id, { alert_system_problems: 'false' });
  });

  it('sends one daily insight for an AI company and skips empty or opted-out users', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    const plain = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS'] } });
    await createLeadFactory(tenant.company.id, {
      customerName: 'Morning Lead',
      assignedToId: tenant.users.SUPER_ADMIN.id,
    });
    const first = await runDailyInsights({ force: true });
    expect(first.sent).toBeGreaterThan(0);
    const second = await runDailyInsights({ force: true });
    expect(second.sent).toBe(0);

    const plainNotes = await prisma.notification.count({
      where: { userId: plain.users.SUPER_ADMIN.id, type: 'DAILY_INSIGHT' },
    });
    expect(plainNotes).toBe(0);

    const other = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    await createLeadFactory(other.company.id, { customerName: 'Opt Out Lead' });
    await saveUserDailyPref(
      { id: other.users.SUPER_ADMIN.id, companyId: other.company.id },
      false
    );
    await runDailyInsights({ force: true });
    const opted = await prisma.notification.count({
      where: { userId: other.users.SUPER_ADMIN.id, type: 'DAILY_INSIGHT' },
    });
    expect(opted).toBe(0);
  });

  it('keeps visible scores on the rule score while shadow mode has too little data', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN', 'SALES_EXECUTIVE'], {
      company: { modules: ['LEADS', 'AI'] },
    });
    const lead = await createLeadFactory(tenant.company.id, {
      customerName: 'Score Lead',
      status: 'INTERESTED',
      assignedToId: tenant.users.SALES_EXECUTIVE.id,
    });
    const trained = await refreshShadowScores(tenant.company.id);
    expect(trained.status).toBe('INSUFFICIENT');
    const visible = await visibleLeadScore(tenant.company.id, lead);
    expect(visible.score).toBe(computeLeadScore(lead).score);

    const denied = await api()
      .put('/api/ai/pex/shadow-score')
      .set(authHeader(tenant.tokens.SALES_EXECUTIVE))
      .send({ optedIn: true });
    expect(denied.status).toBe(403);

    const scope = await resolveAiScope({
      id: tenant.users.SUPER_ADMIN.id,
      companyId: tenant.company.id,
      role: 'SUPER_ADMIN',
    });
    const status = await runTool('system_status', {}, { scope, user: tenant.users.SUPER_ADMIN });
    expect(status.result.problem).toMatch(/No\./);
  });
});
