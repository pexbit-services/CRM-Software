import { describe, it, expect, beforeEach } from 'vitest';
import prisma from '../../src/config/db.js';
import { seedTenant } from '../helpers/session.js';
import { createLeadFactory } from '../factories/leadFactory.js';
import {
  enqueueCallSummaryIfEligible,
  processCallSummaryJob,
} from '../../src/ai/pex/callSummaryPipeline.js';
import { transcribeControl } from '../../src/ai/pex/callTranscribe.js';
import { resetCallSummaryTableCache } from '../../src/ai/pex/callSummaryStore.js';
import { runTool } from '../../src/ai/pex/tools.js';
import { resolveAiScope } from '../../src/ai/pex/scope.js';
import { softDeleteLeads, restoreBatch } from '../../src/services/binService.js';
import { api, authHeader } from '../helpers/http.js';

async function enableSummaries(companyId) {
  await prisma.pexCallSummarySetting.upsert({
    where: { companyId },
    update: { enabled: true, minutesUsed: 0 },
    create: { companyId, enabled: true },
  });
}

async function makeCall(tenant, { name, fixtureKey, employeeId, duration = 45 }) {
  const lead = await createLeadFactory(tenant.company.id, {
    customerName: name,
    assignedToId: employeeId,
  });
  const call = await prisma.callLog.create({
    data: {
      companyId: tenant.company.id,
      leadId: lead.id,
      employeeId,
      customerPhone: lead.phone,
      callType: 'OUTGOING',
      callStatus: 'ANSWERED',
      callStartTime: new Date(),
      durationSeconds: duration,
      recordingKey: `${tenant.company.id}/calls/${lead.id}.wav`,
    },
  });
  return { lead, call, fixtureKey };
}

describe('Pex call summaries integration', () => {
  beforeEach(() => {
    resetCallSummaryTableCache();
    transcribeControl.failNext = false;
    transcribeControl.calls = 0;
  });

  it('creates no job while Call summaries is off', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    const { call } = await makeCall(tenant, {
      name: 'Kiran',
      employeeId: tenant.users.SUPER_ADMIN.id,
    });
    const job = await enqueueCallSummaryIfEligible(tenant.company.id, call, {
      hadRecordingBefore: false,
      fixtureKey: 'en',
    });
    expect(job).toBeNull();
    expect(await prisma.pexCallSummaryJob.count({ where: { callId: call.id } })).toBe(0);
  });

  it('summarizes Hindi, English and Hinglish fixtures once', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    await enableSummaries(tenant.company.id);
    for (const [fixtureKey, name] of [
      ['en', 'Kiran'],
      ['hinglish', 'Kiran'],
      ['hi', 'किरण'],
    ]) {
      const { call } = await makeCall(tenant, {
        name,
        employeeId: tenant.users.SUPER_ADMIN.id,
      });
      const job = await enqueueCallSummaryIfEligible(tenant.company.id, call, {
        hadRecordingBefore: false,
        fixtureKey,
      });
      const first = await processCallSummaryJob(job.id);
      const second = await processCallSummaryJob(job.id);
      expect(first.id).toBe(second.id);
      expect(first.shortSummary).toBeTruthy();
      expect(await prisma.pexCallSummary.count({ where: { callId: call.id } })).toBe(1);
    }
  });

  it('retries a failed transcription and keeps one summary', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    await enableSummaries(tenant.company.id);
    const { call } = await makeCall(tenant, {
      name: 'Kiran',
      employeeId: tenant.users.SUPER_ADMIN.id,
    });
    const job = await enqueueCallSummaryIfEligible(tenant.company.id, call, {
      hadRecordingBefore: false,
      fixtureKey: 'en',
    });
    transcribeControl.failNext = true;
    await expect(processCallSummaryJob(job.id)).rejects.toThrow();
    const summary = await processCallSummaryJob(job.id);
    expect(summary.callId).toBe(call.id);
    expect(await prisma.pexCallSummary.count({ where: { callId: call.id } })).toBe(1);
  });

  it('keeps summaries inside the company and the telecaller scope', async () => {
    const a = await seedTenant(['SUPER_ADMIN', 'TELECALLER'], {
      company: { modules: ['LEADS', 'AI'], name: 'Summary Alpha' },
    });
    const b = await seedTenant(['SUPER_ADMIN'], {
      company: { modules: ['LEADS', 'AI'], name: 'Summary Beta' },
    });
    await enableSummaries(a.company.id);
    await enableSummaries(b.company.id);
    const own = await makeCall(a, { name: 'Kiran', employeeId: a.users.TELECALLER.id });
    const other = await makeCall(a, { name: 'Kiran', employeeId: a.users.SUPER_ADMIN.id });
    const foreign = await makeCall(b, { name: 'Kiran', employeeId: b.users.SUPER_ADMIN.id });
    for (const row of [own, other, foreign]) {
      const job = await enqueueCallSummaryIfEligible(row.call.companyId, row.call, {
        hadRecordingBefore: false,
        fixtureKey: 'en',
      });
      await processCallSummaryJob(job.id);
    }
    const teleScope = await resolveAiScope({
      id: a.users.TELECALLER.id,
      companyId: a.company.id,
      role: 'SALES_EMPLOYEE',
      designation: 'TELECALLER',
    });
    const visible = await runTool(
      'get_call_summary',
      { customer_id: own.lead.id },
      { user: { ...a.users.TELECALLER, companyId: a.company.id }, scope: teleScope }
    );
    const hidden = await runTool(
      'get_call_summary',
      { customer_id: other.lead.id },
      { user: { ...a.users.TELECALLER, companyId: a.company.id }, scope: teleScope }
    );
    const leaked = await runTool(
      'get_call_summary',
      { call_id: foreign.call.id },
      { user: { ...a.users.SUPER_ADMIN, companyId: a.company.id }, scope: await resolveAiScope({
        id: a.users.SUPER_ADMIN.id,
        companyId: a.company.id,
        role: 'SUPER_ADMIN',
      }) }
    );
    expect(visible.result.found).toBe(true);
    expect(hidden.result.found).toBe(false);
    expect(leaked.result.found).toBe(false);
  });

  it('hides a summary in the Bin, restores it, and respects the cost cap', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    await enableSummaries(tenant.company.id);
    const { lead, call } = await makeCall(tenant, {
      name: 'Kiran',
      employeeId: tenant.users.SUPER_ADMIN.id,
    });
    const job = await enqueueCallSummaryIfEligible(tenant.company.id, call, {
      hadRecordingBefore: false,
      fixtureKey: 'en',
    });
    await processCallSummaryJob(job.id);
    const deleted = await softDeleteLeads({
      companyId: tenant.company.id,
      leadIds: [lead.id],
      deletedBy: tenant.users.SUPER_ADMIN,
    });
    const hidden = await prisma.pexCallSummary.findUnique({ where: { callId: call.id } });
    expect(hidden.deletedAt).toBeTruthy();
    await restoreBatch({ companyId: tenant.company.id, batchId: deleted.batchId });
    const restored = await prisma.pexCallSummary.findUnique({ where: { callId: call.id } });
    expect(restored.deletedAt).toBeNull();

    await prisma.pexCallSummarySetting.update({
      where: { companyId: tenant.company.id },
      data: { minutesUsed: 1000, monthlyMinuteCap: 1000, minutesResetAt: new Date() },
    });
    const next = await makeCall(tenant, {
      name: 'Kiran',
      employeeId: tenant.users.SUPER_ADMIN.id,
    });
    const blocked = await enqueueCallSummaryIfEligible(tenant.company.id, next.call, {
      hadRecordingBefore: false,
      fixtureKey: 'en',
    });
    expect(blocked).toBeNull();
  });

  it('lets a scoped user read the transcript and logs that access', async () => {
    const tenant = await seedTenant(['SUPER_ADMIN'], { company: { modules: ['LEADS', 'AI'] } });
    await enableSummaries(tenant.company.id);
    const { call } = await makeCall(tenant, {
      name: 'Kiran',
      employeeId: tenant.users.SUPER_ADMIN.id,
    });
    const job = await enqueueCallSummaryIfEligible(tenant.company.id, call, {
      hadRecordingBefore: false,
      fixtureKey: 'en',
    });
    await processCallSummaryJob(job.id);
    const res = await api()
      .get(`/api/ai/pex/calls/${call.id}/transcript`)
      .set(authHeader(tenant.tokens.SUPER_ADMIN));
    expect(res.status).toBe(200);
    expect(res.body.data.text).toContain('Kiran');
    expect(res.body.data.untrusted).toBe(true);
    expect(await prisma.pexTranscriptAccess.count({ where: { callId: call.id } })).toBe(1);
  });
});
