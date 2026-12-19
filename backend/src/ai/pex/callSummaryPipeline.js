import prisma from '../../config/db.js';
import { env } from '../../config/env.js';
import { replaceSourceChunks, deleteSourceChunks, ragLocalWritesAllowed } from './ragStore.js';
import { chunkText, hashText, languageOf } from './ragText.js';
import { embedPassages } from './ragEmbed.js';
import { transcribeCallAudio } from './callTranscribe.js';
import { generateCallSummary } from './callSummaryGenerate.js';
import { summaryFactsExistInTranscript, validateSummarySchema } from './callSummarySchema.js';
import {
  callSummaryLocalWritesAllowed,
  callSummaryTablesReady,
  companyCanSummarize,
  loadCallSummarySetting,
  monthStart,
} from './callSummaryStore.js';

function minSeconds() {
  return Math.max(0, Number(env.pexCallSummaryMinSeconds) || 20);
}

function retentionDate() {
  const days = Math.max(1, Number(env.aiTranscriptRetentionDays) || 90);
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function billedMinutes(durationSeconds) {
  return Math.max(1, Math.ceil((Number(durationSeconds) || 0) / 60));
}

export async function enqueueCallSummaryIfEligible(
  companyId,
  callLog,
  { hadRecordingBefore, fixtureKey } = {}
) {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady())) return null;
  if (!callLog?.id) return null;
  const hasAudio = Boolean(callLog.recordingKey || callLog.recordingUrl);
  if (!hasAudio || hadRecordingBefore) return null;
  if ((Number(callLog.durationSeconds) || 0) < minSeconds()) return null;
  if (!(await companyCanSummarize(companyId))) return null;
  const setting = await loadCallSummarySetting(companyId);
  if (setting.minutesUsed + billedMinutes(callLog.durationSeconds) > setting.monthlyMinuteCap) {
    return null;
  }
  const existingSummary = await prisma.pexCallSummary.findUnique({ where: { callId: callLog.id } });
  if (existingSummary && !existingSummary.deletedAt) return null;
  const existingJob = await prisma.pexCallSummaryJob.findUnique({ where: { callId: callLog.id } });
  if (existingJob) {
    if (
      existingJob.status === 'DONE' ||
      existingJob.status === 'PENDING' ||
      existingJob.status === 'RUNNING'
    ) {
      return existingJob;
    }
    return prisma.pexCallSummaryJob.update({
      where: { id: existingJob.id },
      data: { status: 'PENDING', error: null, fixtureKey: fixtureKey || existingJob.fixtureKey },
    });
  }
  return prisma.pexCallSummaryJob.create({
    data: {
      companyId,
      callId: callLog.id,
      status: 'PENDING',
      fixtureKey: fixtureKey || null,
    },
  });
}

async function indexCallText({ companyId, sourceType, sourceId, leadId, assignedToId, text }) {
  if (!ragLocalWritesAllowed() || !text) return;
  const pieces = chunkText(text);
  if (!pieces.length) return;
  const embeddings = await embedPassages(pieces);
  await replaceSourceChunks({
    companyId,
    sourceType,
    sourceId,
    leadId,
    assignedToId,
    language: languageOf(text),
    chunks: pieces.map((piece, index) => ({
      text: piece,
      textHash: hashText(piece),
      embedding: embeddings[index] || [],
      language: languageOf(piece),
    })),
  });
}

export async function processCallSummaryJob(jobId) {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady())) return null;
  const job = await prisma.pexCallSummaryJob.findUnique({ where: { id: jobId } });
  if (!job) return null;
  const already = await prisma.pexCallSummary.findUnique({ where: { callId: job.callId } });
  if (already && !already.deletedAt) {
    if (job.status !== 'DONE') {
      await prisma.pexCallSummaryJob.update({ where: { id: job.id }, data: { status: 'DONE' } });
    }
    return already;
  }
  if (!(await companyCanSummarize(job.companyId))) {
    await prisma.pexCallSummaryJob.update({
      where: { id: job.id },
      data: { status: 'SKIPPED', error: null },
    });
    return null;
  }
  const call = await prisma.callLog.findFirst({
    where: { id: job.callId, companyId: job.companyId, deletedAt: null },
    include: { lead: { select: { id: true, customerName: true, assignedToId: true } } },
  });
  if (!call || !(call.recordingKey || call.recordingUrl)) {
    await prisma.pexCallSummaryJob.update({
      where: { id: job.id },
      data: { status: 'SKIPPED' },
    });
    return null;
  }
  await prisma.pexCallSummaryJob.update({
    where: { id: job.id },
    data: { status: 'RUNNING', attempts: { increment: 1 }, error: null },
  });
  try {
    let transcript = await prisma.pexCallTranscript.findUnique({ where: { callId: call.id } });
    if (!transcript) {
      const stt = await transcribeCallAudio({ call, fixtureKey: job.fixtureKey });
      transcript = await prisma.pexCallTranscript.create({
        data: {
          companyId: job.companyId,
          callId: call.id,
          leadId: call.leadId,
          employeeId: call.employeeId,
          language: stt.language,
          confidence: stt.confidence,
          text: stt.text,
          segments: stt.segments || [],
          expiresAt: retentionDate(),
        },
      });
    } else if (transcript.deletedAt) {
      transcript = await prisma.pexCallTranscript.update({
        where: { id: transcript.id },
        data: { deletedAt: null },
      });
    }
    const generated = await generateCallSummary({
      text: transcript.text,
      language: transcript.language,
      confidence: transcript.confidence,
      customerName: call.lead?.customerName || '',
    });
    const schema = validateSummarySchema(generated);
    const facts = generated.unclear
      ? { ok: true }
      : summaryFactsExistInTranscript(generated, transcript.text);
    if (!schema.ok || !facts.ok) {
      throw new Error('Summary could not be confirmed from the transcript');
    }
    const summary = await prisma.pexCallSummary.create({
      data: {
        companyId: job.companyId,
        callId: call.id,
        transcriptId: transcript.id,
        leadId: call.leadId,
        employeeId: call.employeeId,
        language: generated.language,
        shortSummary: generated.shortSummary,
        customerRequest: generated.customerRequest,
        objections: generated.objections,
        promises: generated.promises,
        mood: generated.mood,
        nextStep: generated.nextStep,
        suggestedFollowUps: generated.suggestedFollowUps,
        unclear: generated.unclear === true,
      },
    });
    const setting = await loadCallSummarySetting(job.companyId);
    await prisma.pexCallSummarySetting.update({
      where: { companyId: job.companyId },
      data: {
        minutesUsed: setting.minutesUsed + billedMinutes(call.durationSeconds),
        minutesResetAt: monthStart(),
      },
    });
    await indexCallText({
      companyId: job.companyId,
      sourceType: 'transcript',
      sourceId: transcript.id,
      leadId: call.leadId,
      assignedToId: call.lead?.assignedToId || call.employeeId,
      text: transcript.text,
    });
    await indexCallText({
      companyId: job.companyId,
      sourceType: 'call_summary',
      sourceId: summary.id,
      leadId: call.leadId,
      assignedToId: call.lead?.assignedToId || call.employeeId,
      text: summary.shortSummary,
    });
    await prisma.pexCallSummaryJob.update({
      where: { id: job.id },
      data: { status: 'DONE', error: null },
    });
    return summary;
  } catch (err) {
    await prisma.pexCallSummaryJob.update({
      where: { id: job.id },
      data: { status: 'FAILED', error: String(err.message || err).slice(0, 500) },
    });
    throw err;
  }
}

export async function processNextCallSummaryJob() {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady())) return null;
  const job = await prisma.pexCallSummaryJob.findFirst({
    where: { status: { in: ['PENDING', 'FAILED'] }, attempts: { lt: 3 } },
    orderBy: { createdAt: 'asc' },
  });
  if (!job) return null;
  return processCallSummaryJob(job.id);
}

export async function hideCallSummariesForLeads(companyId, leadIds) {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady()) || !leadIds?.length)
    return;
  const now = new Date();
  await prisma.pexCallTranscript.updateMany({
    where: { companyId, leadId: { in: leadIds }, deletedAt: null },
    data: { deletedAt: now },
  });
  await prisma.pexCallSummary.updateMany({
    where: { companyId, leadId: { in: leadIds }, deletedAt: null },
    data: { deletedAt: now },
  });
}

export async function restoreCallSummariesForLeads(companyId, leadIds) {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady()) || !leadIds?.length)
    return;
  await prisma.pexCallTranscript.updateMany({
    where: { companyId, leadId: { in: leadIds }, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  await prisma.pexCallSummary.updateMany({
    where: { companyId, leadId: { in: leadIds }, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
}

export async function purgeCallSummariesForLeads(companyId, leadIds) {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady()) || !leadIds?.length)
    return;
  const transcripts = await prisma.pexCallTranscript.findMany({
    where: { companyId, leadId: { in: leadIds } },
    select: { id: true },
  });
  const summaries = await prisma.pexCallSummary.findMany({
    where: { companyId, leadId: { in: leadIds } },
    select: { id: true },
  });
  await deleteSourceChunks({
    companyId,
    sourceType: 'transcript',
    sourceIds: transcripts.map((row) => row.id),
  });
  await deleteSourceChunks({
    companyId,
    sourceType: 'call_summary',
    sourceIds: summaries.map((row) => row.id),
  });
  await prisma.pexCallSummary.deleteMany({ where: { companyId, leadId: { in: leadIds } } });
  await prisma.pexCallTranscript.deleteMany({ where: { companyId, leadId: { in: leadIds } } });
}

export async function purgeExpiredTranscripts() {
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady())) return 0;
  const expired = await prisma.pexCallTranscript.findMany({
    where: { expiresAt: { lt: new Date() } },
    select: { id: true, companyId: true, callId: true },
  });
  for (const row of expired) {
    const summary = await prisma.pexCallSummary.findUnique({ where: { callId: row.callId } });
    if (summary) {
      await deleteSourceChunks({
        companyId: row.companyId,
        sourceType: 'call_summary',
        sourceIds: [summary.id],
      });
      await prisma.pexCallSummary.delete({ where: { id: summary.id } });
    }
    await deleteSourceChunks({
      companyId: row.companyId,
      sourceType: 'transcript',
      sourceIds: [row.id],
    });
    await prisma.pexCallTranscript.delete({ where: { id: row.id } });
  }
  return expired.length;
}
