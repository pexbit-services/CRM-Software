import prisma from '../config/db.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { enforcePexGate } from '../ai/pex/gate.js';
import { streamPexChat } from '../ai/pex/chatService.js';
import { publicEffortCatalog, publicModelCatalog } from '../ai/pex/registry.js';
import { resolveAiScope } from '../ai/pex/scope.js';
import { topPriorities } from '../ai/pex/priorities.js';
import { canAccessAI } from '../utils/moduleAccess.js';

function sendGate(res, gate) {
  return res.status(gate.status).json({ success: false, message: gate.message });
}

export const getPexCatalog = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const sub = req.user.company?.subscription;
  const pref = await prisma.aiUserPreference.findUnique({
    where: { userId_companyId: { userId: req.user.id, companyId: req.user.companyId } },
  });
  res.json({
    success: true,
    data: {
      models: publicModelCatalog({ role: req.user.role, proAccess: sub?.aiProAccess || 'admins' }),
      efforts: publicEffortCatalog({
        role: req.user.role,
        proAccess: sub?.aiProAccess || 'admins',
      }),
      preference: {
        modelKey: pref?.modelKey || 'standard',
        effortKey: pref?.effortKey || 'medium',
        language: pref?.language || null,
      },
    },
  });
});

export const savePexPreference = asyncHandler(async (req, res) => {
  const modelKey = String(req.body?.modelKey || 'standard');
  const effortKey = String(req.body?.effortKey || 'medium');
  const gate = await enforcePexGate(req, { modelKey, effortKey });
  if (gate) return sendGate(res, gate);
  const pref = await prisma.aiUserPreference.upsert({
    where: { userId_companyId: { userId: req.user.id, companyId: req.user.companyId } },
    update: { modelKey, effortKey, language: req.body?.language || null },
    create: {
      userId: req.user.id,
      companyId: req.user.companyId,
      modelKey,
      effortKey,
      language: req.body?.language || null,
    },
  });
  res.json({ success: true, data: { modelKey: pref.modelKey, effortKey: pref.effortKey } });
});

export const getPexPriorities = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const scope = await resolveAiScope(req.user);
  const items = await topPriorities(scope);
  res.json({ success: true, data: items });
});

export const streamPexAnswer = asyncHandler(async (req, res) => {
  const modelKey = String(req.body?.model || req.body?.modelKey || 'standard');
  const effortKey = String(req.body?.effort || req.body?.effortKey || 'medium');
  const question = String(req.body?.question || '').trim();
  const gate = await enforcePexGate(req, { modelKey, effortKey });
  if (gate) return sendGate(res, gate);
  if (!question) {
    return res.status(400).json({ success: false, message: 'Please enter a question.' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  const controller = new AbortController();
  req.on('close', () => controller.abort());

  const emit = (event) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  };

  await streamPexChat({
    user: req.user,
    question,
    modelKey,
    effortKey,
    conversationId: req.body?.conversationId || null,
    signal: controller.signal,
    emit,
  });
  res.end();
});

export const savePexFeedback = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const messageId = String(req.body?.messageId || '');
  const vote = req.body?.vote === 'down' ? 'DOWN' : 'UP';
  const message = await prisma.aiMessage.findFirst({
    where: { id: messageId, companyId: req.user.companyId, userId: req.user.id },
  });
  if (!message) {
    return res.status(404).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  await prisma.aiFeedback.create({
    data: {
      companyId: req.user.companyId,
      userId: req.user.id,
      conversationId: message.conversationId,
      messageId: message.id,
      vote,
      comment: req.body?.comment ? String(req.body.comment).slice(0, 500) : null,
    },
  });
  res.json({ success: true });
});

export const getPexUsage = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const sub = req.user.company?.subscription;
  const start = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
  const used = await prisma.aiUsage.aggregate({
    where: { companyId: req.user.companyId, createdAt: { gte: start } },
    _sum: { creditsUsed: true },
  });
  const { loadCallSummarySetting } = await import('../ai/pex/callSummaryStore.js');
  const summaries = await loadCallSummarySetting(req.user.companyId);
  res.json({
    success: true,
    data: {
      entitled: true,
      used: used._sum.creditsUsed || 0,
      limit: sub?.aiMonthlyCreditLimit || sub?.aiCreditsMonthly || 500,
      proAccess: sub?.aiProAccess || 'admins',
      callSummaries: summaries.enabled === true,
      callSummaryMinutesUsed: summaries.minutesUsed,
      callSummaryMinutesLimit: summaries.monthlyMinuteCap,
      shadowScore: await shadowUsage(req.user),
    },
  });
});

async function shadowUsage(user) {
  if (user.role !== 'SUPER_ADMIN') return null;
  try {
    const { alertTablesReady } = await import('../ai/pex/alertStore.js');
    if (!(await alertTablesReady())) return { status: 'INSUFFICIENT', optedIn: false };
    const model = await prisma.pexShadowModel.findUnique({ where: { companyId: user.companyId } });
    return {
      status: model?.status || 'INSUFFICIENT',
      optedIn: Boolean(model?.optedIn),
      beatsBaseline: Boolean(model?.beatsBaseline),
    };
  } catch {
    return { status: 'INSUFFICIENT', optedIn: false };
  }
}

export const savePexCallSummaries = asyncHandler(async (req, res) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  if (!canAccessAI(req.user.company)) {
    return res.status(403).json({
      success: false,
      message: 'Pex AI is not active for your company. Ask your Super Admin to unlock it.',
    });
  }
  const { callSummaryLocalWritesAllowed, callSummaryTablesReady } =
    await import('../ai/pex/callSummaryStore.js');
  if (!callSummaryLocalWritesAllowed() || !(await callSummaryTablesReady())) {
    return res.status(503).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  const enabled = req.body?.enabled === true;
  await prisma.pexCallSummarySetting.upsert({
    where: { companyId: req.user.companyId },
    update: { enabled },
    create: { companyId: req.user.companyId, enabled },
  });
  res.json({ success: true, data: { callSummaries: enabled } });
});

export const getPexCallTranscript = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const { callSummaryTablesReady } = await import('../ai/pex/callSummaryStore.js');
  if (!(await callSummaryTablesReady())) {
    return res.status(404).json({ success: false, message: 'Transcript not found' });
  }
  const scope = await resolveAiScope(req.user);
  const { callScopeWhere } = await import('../ai/pex/scope.js');
  const call = await prisma.callLog.findFirst({
    where: { id: req.params.callId, ...callScopeWhere(scope) },
    select: { id: true },
  });
  if (!call) return res.status(404).json({ success: false, message: 'Transcript not found' });
  const transcript = await prisma.pexCallTranscript.findFirst({
    where: { callId: call.id, companyId: req.user.companyId, deletedAt: null },
  });
  if (!transcript) return res.status(404).json({ success: false, message: 'Transcript not found' });
  await prisma.pexTranscriptAccess.create({
    data: { companyId: req.user.companyId, callId: call.id, userId: req.user.id },
  });
  res.json({
    success: true,
    data: {
      language: transcript.language,
      text: transcript.text,
      untrusted: true,
    },
  });
});

export const savePexCallSummaryFeedback = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const summary = await prisma.pexCallSummary.findFirst({
    where: { id: req.params.id, companyId: req.user.companyId, deletedAt: null },
  });
  if (!summary) return res.status(404).json({ success: false, message: 'Summary not found' });
  const scope = await resolveAiScope(req.user);
  const { callScopeWhere } = await import('../ai/pex/scope.js');
  const call = await prisma.callLog.findFirst({
    where: { id: summary.callId, ...callScopeWhere(scope) },
    select: { id: true },
  });
  if (!call) return res.status(403).json({ success: false, message: 'Access denied' });
  const vote = req.body?.vote === 'down' ? 'down' : req.body?.vote === 'up' ? 'up' : null;
  const correction =
    req.body?.correction && typeof req.body.correction === 'object' ? req.body.correction : null;
  await prisma.pexCallSummaryFeedback.create({
    data: {
      companyId: req.user.companyId,
      summaryId: summary.id,
      userId: req.user.id,
      vote,
      comment: req.body?.comment ? String(req.body.comment).slice(0, 500) : null,
      correction,
    },
  });
  if (correction) {
    await prisma.pexCallSummary.update({
      where: { id: summary.id },
      data: { correction },
    });
  }
  res.json({ success: true });
});

export const savePexProAccess = asyncHandler(async (req, res) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  if (!canAccessAI(req.user.company)) {
    return res.status(403).json({
      success: false,
      message: 'Pex AI is not active for your company. Ask your Super Admin to unlock it.',
    });
  }
  const value = req.body?.proAccess === 'everyone' ? 'everyone' : 'admins';
  await prisma.workspaceSubscription.update({
    where: { companyId: req.user.companyId },
    data: { aiProAccess: value, aiEnabled: true },
  });
  res.json({ success: true, data: { proAccess: value } });
});

export const listPexConversations = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const rows = await prisma.aiConversation.findMany({
    where: { companyId: req.user.companyId, userId: req.user.id },
    orderBy: { updatedAt: 'desc' },
    take: 20,
    select: { id: true, title: true, updatedAt: true },
  });
  res.json({ success: true, data: rows });
});

export const getPexConversation = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: req.params.id, companyId: req.user.companyId, userId: req.user.id },
    include: { messages: { orderBy: { createdAt: 'asc' } } },
  });
  if (!conversation) {
    return res.status(404).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  res.json({
    success: true,
    data: {
      id: conversation.id,
      messages: conversation.messages.map((m) => ({
        id: m.id,
        role: m.role === 'ASSISTANT' ? 'assistant' : 'user',
        content: m.content,
      })),
    },
  });
});

export const deletePexConversation = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: req.params.id, companyId: req.user.companyId, userId: req.user.id },
  });
  if (!conversation) {
    return res.status(404).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  await prisma.aiConversation.delete({ where: { id: conversation.id } });
  res.json({ success: true });
});

export const rejectPexAction = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const { loadOwnProposal } = await import('../ai/pex/proposals.js');
  const action = await loadOwnProposal(req.user, req.params.id);
  if (!action || action.status !== 'PROPOSED') {
    return res.status(409).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  await prisma.aiAction.update({ where: { id: action.id }, data: { status: 'REJECTED' } });
  res.json({ success: true });
});

export const savePexShadowOptIn = asyncHandler(async (req, res) => {
  if (req.user.role !== 'SUPER_ADMIN') {
    return res.status(403).json({ success: false, message: 'Insufficient permissions' });
  }
  const { refreshShadowScores, setShadowOptIn } = await import('../ai/pex/shadowScore.js');
  await refreshShadowScores(req.user.companyId);
  const model = await setShadowOptIn(req.user.companyId, req.body?.optedIn === true);
  res.json({
    success: true,
    data: { optedIn: model.optedIn, beatsBaseline: model.beatsBaseline, status: model.status },
  });
});

export const confirmPexAction = asyncHandler(async (req, res) => {
  const gate = await enforcePexGate(req);
  if (gate) return sendGate(res, gate);
  const { loadOwnProposal } = await import('../ai/pex/proposals.js');
  const action = await loadOwnProposal(req.user, req.params.id);
  if (!action || action.status !== 'PROPOSED') {
    return res.status(409).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  const leadId = action.payload?.leadId;
  const followUp = leadId
    ? await prisma.followUp.findFirst({
        where: {
          leadId,
          deletedAt: null,
          createdAt: { gte: action.createdAt },
          lead: { companyId: req.user.companyId, deletedAt: null },
        },
      })
    : null;
  if (!followUp) {
    return res.status(409).json({
      success: false,
      message:
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).',
    });
  }
  await prisma.aiAction.update({
    where: { id: action.id },
    data: { status: 'CONFIRMED', confirmedBy: req.user.id, executedAt: new Date() },
  });
  res.json({ success: true });
});
