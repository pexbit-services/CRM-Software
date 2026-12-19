import prisma from '../../config/db.js';
import { leadScopeWhere } from './scope.js';

const PROPOSAL_TTL_MS = 10 * 60 * 1000;

export async function expireStaleProposals(companyId) {
  const cutoff = new Date(Date.now() - PROPOSAL_TTL_MS);
  await prisma.aiAction.updateMany({
    where: { companyId, status: 'PROPOSED', createdAt: { lt: cutoff } },
    data: { status: 'EXPIRED' },
  });
}

export async function createFollowUpProposal({ user, scope, conversationId, input }) {
  const leadId = String(input.customer_id || input.leadId || '');
  const lead = await prisma.lead.findFirst({
    where: { ...leadScopeWhere(scope), id: leadId },
    select: { id: true, customerName: true },
  });
  if (!lead) return { ok: false, message: 'I could not find that customer.' };

  const scheduledAt = input.scheduledAt
    ? new Date(input.scheduledAt)
    : new Date(Date.now() + 24 * 60 * 60 * 1000);
  if (Number.isNaN(scheduledAt.getTime())) {
    return { ok: false, message: 'Please choose a valid follow-up time.' };
  }

  const action = await prisma.aiAction.create({
    data: {
      companyId: user.companyId,
      userId: user.id,
      conversationId: conversationId || null,
      actionType: 'create_follow_up',
      status: 'PROPOSED',
      payload: {
        leadId: lead.id,
        customerName: lead.customerName,
        scheduledAt: scheduledAt.toISOString(),
        remarks: String(input.remarks || 'Follow-up suggested by Pex AI').slice(0, 500),
      },
    },
  });

  return {
    ok: true,
    proposal: {
      id: action.id,
      actionType: action.actionType,
      leadId: lead.id,
      customerName: lead.customerName,
      scheduledAt: scheduledAt.toISOString(),
      remarks: action.payload.remarks,
      expiresAt: new Date(action.createdAt.getTime() + PROPOSAL_TTL_MS).toISOString(),
    },
  };
}

export async function loadOwnProposal(user, actionId) {
  await expireStaleProposals(user.companyId);
  return prisma.aiAction.findFirst({
    where: { id: actionId, companyId: user.companyId, userId: user.id },
  });
}
