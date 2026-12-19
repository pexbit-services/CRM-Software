import prisma from '../../config/db.js';
import { callScopeWhere, resolveAiScope } from './scope.js';
import { callSummaryTablesReady } from './callSummaryStore.js';

function publicSummary(row) {
  if (!row || row.deletedAt) return null;
  const correction = row.correction && typeof row.correction === 'object' ? row.correction : null;
  return {
    id: row.id,
    language: row.language,
    shortSummary: correction?.shortSummary || row.shortSummary,
    customerRequest: correction?.customerRequest || row.customerRequest,
    objections: correction?.objections || row.objections,
    promises: correction?.promises || row.promises,
    mood: correction?.mood || row.mood,
    nextStep: correction?.nextStep || row.nextStep,
    suggestedFollowUps: row.suggestedFollowUps || [],
    unclear: row.unclear,
    corrected: Boolean(correction),
  };
}

export async function attachCallSummaries(calls, user) {
  if (!calls?.length || !(await callSummaryTablesReady())) return calls;
  try {
    const scope = await resolveAiScope(user);
    const ids = calls.map((call) => call.id);
    const rows = await prisma.pexCallSummary.findMany({
      where: {
        companyId: user.companyId,
        callId: { in: ids },
        deletedAt: null,
        call: callScopeWhere(scope),
      },
    });
    const byCall = new Map(rows.map((row) => [row.callId, publicSummary(row)]));
    return calls.map((call) => ({
      ...call,
      pexSummary: byCall.get(call.id) || null,
    }));
  } catch {
    return calls;
  }
}

export async function readCallSummaryForUser(user, { callId, customerId }) {
  if (!(await callSummaryTablesReady())) return null;
  const scope = await resolveAiScope(user);
  const where = {
    companyId: user.companyId,
    deletedAt: null,
    call: callScopeWhere(scope),
  };
  if (callId) where.callId = callId;
  else if (customerId) where.leadId = customerId;
  else return null;
  const row = await prisma.pexCallSummary.findFirst({
    where,
    orderBy: { createdAt: 'desc' },
  });
  return publicSummary(row);
}
