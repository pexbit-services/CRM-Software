import prisma from '../../config/db.js';
import { cacheGetOrSet, cacheKey } from '../../utils/cache.js';
import { resolveDateRange } from './dates.js';
import { callScopeWhere, leadScopeWhere } from './scope.js';
import { maskPhoneLast4, wantsFullPhone } from './format.js';
import { normalizePersonName } from './language.js';
import { searchNotesSemantic } from './ragSearch.js';
import { readCallSummaryForUser } from './callSummaryView.js';

const ROW_CAP = 20;

const SCHEMAS = {
  search_customers: {
    query: 'string',
    status: 'string',
    page: 'number',
    limit: 'number',
  },
  get_customer: { customer_id: 'string', customerId: 'string' },
  list_followups: {
    range: 'string',
    status: 'string',
    owner: 'string',
    from: 'string',
    to: 'string',
  },
  dashboard_summary: { range: 'string', from: 'string', to: 'string' },
  funnel_summary: { range: 'string', from: 'string', to: 'string' },
  source_breakdown: { range: 'string', from: 'string', to: 'string' },
  call_stats: { range: 'string', owner: 'string', from: 'string', to: 'string' },
  list_missed_calls: {
    range: 'string',
    owner: 'string',
    returned: 'string',
    from: 'string',
    to: 'string',
  },
  team_performance: { range: 'string', from: 'string', to: 'string' },
  unassigned_leads: {},
  best_next_calls: { limit: 'number' },
  list_templates: { kind: 'string' },
  search_notes_semantic: {
    query: 'string',
    customer_id: 'string',
    source_type: 'string',
    limit: 'number',
  },
  get_call_summary: {
    call_id: 'string',
    customer_id: 'string',
    query: 'string',
  },
  list_team_members: {},
  system_status: {},
  propose_follow_up: {
    customer_id: 'string',
    leadId: 'string',
    scheduledAt: 'string',
    remarks: 'string',
  },
};

function pageArgs(input = {}) {
  const page = Math.max(1, Number(input.page) || 1);
  const take = Math.min(ROW_CAP, Math.max(1, Number(input.limit) || ROW_CAP));
  return { skip: (page - 1) * take, take, page };
}

function rangeFrom(input = {}) {
  return resolveDateRange(input.range || 'today', { from: input.from, to: input.to });
}

function publicLead(lead, revealPhone) {
  return {
    name: lead.customerName,
    status: lead.status,
    source: lead.source,
    phone: revealPhone ? lead.phone : maskPhoneLast4(lead.phone),
    assignedTo: lead.assignedTo?.name || null,
    followUpDate: lead.followUpDate,
    customerRef: lead.id,
  };
}

async function searchCustomers(ctx, input) {
  const { skip, take } = pageArgs(input);
  const query = String(input.query || '').trim();
  const where = leadScopeWhere(ctx.scope);
  if (input.status) where.status = String(input.status);
  const rows = await prisma.lead.findMany({
    where,
    include: { assignedTo: { select: { name: true } } },
    orderBy: { updatedAt: 'desc' },
    take: 200,
  });
  const needle = normalizePersonName(query);
  const matched = query
    ? rows.filter(
        (row) =>
          normalizePersonName(row.customerName).includes(needle) ||
          String(row.phone).includes(query)
      )
    : rows;
  const slice = matched.slice(skip, skip + take);
  return {
    total: matched.length,
    matches: slice.map((row) => publicLead(row, ctx.revealPhone)),
    askWhich: matched.length > 1 && query ? matched.slice(0, 5).map((row) => row.customerName) : [],
  };
}

async function getCustomer(ctx, input) {
  const id = String(input.customer_id || input.customerId || '');
  const lead = await prisma.lead.findFirst({
    where: { ...leadScopeWhere(ctx.scope), id },
    include: {
      assignedTo: { select: { name: true } },
      followUps: { where: { deletedAt: null }, orderBy: { scheduledAt: 'desc' }, take: 5 },
      notes: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 5 },
      callLogs: {
        where: { deletedAt: null },
        orderBy: { callStartTime: 'desc' },
        take: 5,
        select: { callType: true, callStatus: true, callStartTime: true, durationSeconds: true },
      },
    },
  });
  if (!lead) return { found: false };
  return {
    found: true,
    customer: publicLead(lead, ctx.revealPhone),
    followUps: lead.followUps.map((row) => ({
      scheduledAt: row.scheduledAt,
      done: row.isCompleted,
      remarks: row.remarks,
    })),
    notes: lead.notes.map((row) => ({ content: row.content, createdAt: row.createdAt })),
    calls: lead.callLogs,
  };
}

async function listFollowups(ctx, input) {
  const { from, to } = rangeFrom(input);
  const where = {
    deletedAt: null,
    scheduledAt: { gte: from, lte: to },
    lead: leadScopeWhere(ctx.scope),
  };
  if (input.status === 'done') where.isCompleted = true;
  if (input.status === 'pending') where.isCompleted = false;
  if (ctx.scope.userIds) where.employeeId = { in: ctx.scope.userIds };
  const rows = await prisma.followUp.findMany({
    where,
    include: { lead: { select: { customerName: true } } },
    orderBy: { scheduledAt: 'asc' },
    take: ROW_CAP,
  });
  return {
    count: rows.length,
    items: rows.map((row) => ({
      customer: row.lead?.customerName,
      scheduledAt: row.scheduledAt,
      done: row.isCompleted,
    })),
  };
}

async function dashboardSummary(ctx, input) {
  const { from, to } = rangeFrom(input);
  const leadWhere = { ...leadScopeWhere(ctx.scope), createdAt: { gte: from, lte: to } };
  const [leads, followUps, calls] = await Promise.all([
    prisma.lead.count({ where: leadWhere }),
    prisma.followUp.count({
      where: {
        deletedAt: null,
        scheduledAt: { gte: from, lte: to },
        lead: leadScopeWhere(ctx.scope),
        ...(ctx.scope.userIds ? { employeeId: { in: ctx.scope.userIds } } : {}),
      },
    }),
    prisma.callLog.count({
      where: { ...callScopeWhere(ctx.scope), callStartTime: { gte: from, lte: to } },
    }),
  ]);
  return { leads, followUps, calls };
}

async function funnelSummary(ctx, input) {
  const { from, to } = rangeFrom(input);
  const rows = await prisma.lead.groupBy({
    by: ['status'],
    where: { ...leadScopeWhere(ctx.scope), createdAt: { gte: from, lte: to } },
    _count: { _all: true },
  });
  return { stages: rows.map((row) => ({ status: row.status, count: row._count._all })) };
}

async function sourceBreakdown(ctx, input) {
  const { from, to } = rangeFrom(input);
  const rows = await prisma.lead.groupBy({
    by: ['source'],
    where: { ...leadScopeWhere(ctx.scope), createdAt: { gte: from, lte: to } },
    _count: { _all: true },
  });
  return { sources: rows.map((row) => ({ source: row.source, count: row._count._all })) };
}

async function callStats(ctx, input) {
  const { from, to } = rangeFrom(input);
  const where = { ...callScopeWhere(ctx.scope), callStartTime: { gte: from, lte: to } };
  const [total, missed] = await Promise.all([
    prisma.callLog.count({ where }),
    prisma.callLog.count({
      where: { ...where, OR: [{ callType: 'MISSED' }, { callStatus: 'MISSED' }] },
    }),
  ]);
  return { total, missed };
}

async function listMissedCalls(ctx, input) {
  const { from, to } = rangeFrom(input);
  const rows = await prisma.callLog.findMany({
    where: {
      ...callScopeWhere(ctx.scope),
      callStartTime: { gte: from, lte: to },
      OR: [{ callType: 'MISSED' }, { callStatus: 'MISSED' }],
    },
    include: { lead: { select: { customerName: true } } },
    orderBy: { callStartTime: 'desc' },
    take: ROW_CAP,
  });
  return {
    count: rows.length,
    items: rows.map((row) => ({
      customer: row.lead?.customerName || null,
      phone: ctx.revealPhone ? row.customerPhone : maskPhoneLast4(row.customerPhone),
      at: row.callStartTime,
    })),
  };
}

async function teamPerformance(ctx, input) {
  if (ctx.scope.kind === 'self') return { allowed: false, rows: [] };
  const { from, to } = rangeFrom(input);
  const users = await prisma.user.findMany({
    where: {
      companyId: ctx.scope.companyId,
      status: 'ACTIVE',
      ...(ctx.scope.userIds ? { id: { in: ctx.scope.userIds } } : {}),
    },
    select: { id: true, name: true },
    take: ROW_CAP,
  });
  const rows = [];
  for (const user of users) {
    const calls = await prisma.callLog.count({
      where: {
        companyId: ctx.scope.companyId,
        deletedAt: null,
        employeeId: user.id,
        callStartTime: { gte: from, lte: to },
      },
    });
    rows.push({ name: user.name, calls });
  }
  return { allowed: true, count: rows.length, rows };
}

async function unassignedLeads(ctx) {
  if (ctx.scope.kind === 'self') return { count: 0, items: [] };
  const rows = await prisma.lead.findMany({
    where: { companyId: ctx.scope.companyId, deletedAt: null, assignedToId: null },
    orderBy: { createdAt: 'desc' },
    take: ROW_CAP,
  });
  return { count: rows.length, items: rows.map((row) => publicLead(row, false)) };
}

async function bestNextCalls(ctx, input) {
  const limit = Math.min(10, Math.max(1, Number(input.limit) || 3));
  const rows = await prisma.lead.findMany({
    where: {
      ...leadScopeWhere(ctx.scope),
      status: { notIn: ['CONVERTED', 'NOT_INTERESTED', 'LOST'] },
    },
    take: 100,
  });
  const { visibleLeadScore } = await import('./shadowScore.js');
  const scored = [];
  for (const lead of rows) {
    const scoredLead = await visibleLeadScore(ctx.scope.companyId, lead);
    scored.push({ lead, score: scoredLead.score });
  }
  scored.sort((a, b) => b.score - a.score);
  scored.splice(limit);
  return {
    items: scored.map((row) => ({
      name: row.lead.customerName,
      status: row.lead.status,
      score: row.score,
    })),
  };
}

async function listTemplates(_ctx, input) {
  return {
    kind: input.kind || 'all',
    items: [],
    note: 'Message templates are saved on this device. Open WhatsApp templates or Email templates to review them.',
  };
}

async function listTeamMembers(ctx) {
  const rows = await prisma.user.findMany({
    where: {
      companyId: ctx.scope.companyId,
      status: 'ACTIVE',
      ...(ctx.scope.userIds ? { id: { in: ctx.scope.userIds } } : {}),
    },
    select: { name: true, designation: true, role: true },
    take: ROW_CAP,
  });
  return { items: rows };
}

async function systemStatus(ctx) {
  const company = await prisma.company.findFirst({
    where: { id: ctx.scope.companyId },
    select: { ivrIntegration: { select: { status: true } } },
  });
  const calling =
    company?.ivrIntegration?.status === 'CONNECTED'
      ? 'Calling is connected.'
      : 'Calling is not connected yet.';
  const { workspaceSystemStatus } = await import('./healthMonitor.js');
  const status = await workspaceSystemStatus(ctx.scope.companyId);
  return {
    calling,
    imports: 'Imports are available.',
    email: 'Email status is normal.',
    problem: status.problem,
  };
}

async function getCallSummary(ctx, input) {
  let customerId = input.customer_id || null;
  if (!input.call_id && !customerId && input.query) {
    const needle = String(input.query).toLowerCase();
    const leads = await prisma.lead.findMany({
      where: leadScopeWhere(ctx.scope),
      select: { id: true, customerName: true },
      take: 50,
    });
    customerId =
      leads.find((lead) => lead.customerName && needle.includes(lead.customerName.toLowerCase()))
        ?.id || null;
  }
  const summary = await readCallSummaryForUser(ctx.user, {
    callId: input.call_id || null,
    customerId,
  });
  if (!summary) return { found: false, message: 'I could not find a call summary.' };
  return { found: true, untrusted: true, summary };
}

async function proposeFollowUp(ctx, input) {
  const { createFollowUpProposal } = await import('./proposals.js');
  return createFollowUpProposal({
    user: ctx.user,
    scope: ctx.scope,
    conversationId: ctx.conversationId,
    input,
  });
}

const TOOLS = {
  search_customers: searchCustomers,
  get_customer: getCustomer,
  list_followups: listFollowups,
  dashboard_summary: dashboardSummary,
  funnel_summary: funnelSummary,
  source_breakdown: sourceBreakdown,
  call_stats: callStats,
  list_missed_calls: listMissedCalls,
  team_performance: teamPerformance,
  unassigned_leads: unassignedLeads,
  best_next_calls: bestNextCalls,
  list_templates: listTemplates,
  search_notes_semantic: searchNotesSemantic,
  get_call_summary: getCallSummary,
  list_team_members: listTeamMembers,
  system_status: systemStatus,
  propose_follow_up: proposeFollowUp,
};

export const TOOL_SCHEMAS = Object.entries(SCHEMAS)
  .filter(([name]) => name !== 'propose_follow_up')
  .map(([name, properties]) => ({
    name,
    description: `Read CRM data for ${name.replace(/_/g, ' ')}.`,
    input_schema: {
      type: 'object',
      properties: Object.fromEntries(
        Object.entries(properties).map(([key, type]) => [key, { type }])
      ),
      additionalProperties: false,
    },
  }));

TOOL_SCHEMAS.push({
  name: 'propose_follow_up',
  description: 'Propose a follow-up. This does not create it until the user confirms.',
  input_schema: {
    type: 'object',
    properties: {
      customer_id: { type: 'string' },
      scheduledAt: { type: 'string' },
      remarks: { type: 'string' },
    },
    additionalProperties: false,
  },
});

export function validateToolInput(name, input) {
  if (!TOOLS[name]) return { ok: false, error: 'Unknown tool' };
  if (input == null) return { ok: true };
  if (typeof input !== 'object' || Array.isArray(input))
    return { ok: false, error: 'Invalid input' };
  const allowed = SCHEMAS[name] || {};
  for (const [key, value] of Object.entries(input)) {
    if (!allowed[key]) return { ok: false, error: 'Invalid input' };
    if (value == null || value === '') continue;
    const expected = allowed[key];
    if (expected === 'number' && !Number.isFinite(Number(value))) {
      return { ok: false, error: 'Invalid input' };
    }
    if (expected === 'string' && typeof value !== 'string' && typeof value !== 'number') {
      return { ok: false, error: 'Invalid input' };
    }
  }
  if (input.range) {
    try {
      resolveDateRange(input.range, { from: input.from, to: input.to });
    } catch {
      return { ok: false, error: 'Invalid date range' };
    }
  }
  return { ok: true };
}

const CACHEABLE = new Set([
  'dashboard_summary',
  'funnel_summary',
  'source_breakdown',
  'call_stats',
  'team_performance',
]);

export async function runTool(name, input, ctx) {
  const check = validateToolInput(name, input || {});
  if (!check.ok) return { error: check.error };
  const scopePart = `${ctx.scope.kind}:${(ctx.scope.userIds || ['all']).join(',')}`;
  const loader = () => TOOLS[name](ctx, input || {});
  const result = CACHEABLE.has(name)
    ? await cacheGetOrSet(
        cacheKey(ctx.scope.companyId, 'pex', `${name}:${scopePart}:${JSON.stringify(input || {})}`),
        30,
        loader
      )
    : await loader();
  const text = JSON.stringify(result);
  if (text.length <= 8000) return { result };
  return { result: { truncated: true, preview: text.slice(0, 8000) } };
}

export function toolStepKey(name) {
  if (name === 'list_followups') return 'followups';
  if (name === 'list_missed_calls' || name === 'call_stats' || name === 'get_customer')
    return 'calls';
  if (name === 'search_customers') return 'customers';
  if (name === 'search_notes_semantic') return 'notes';
  if (name === 'get_call_summary') return 'summary';
  if (name === 'dashboard_summary' || name === 'funnel_summary' || name === 'source_breakdown') {
    return 'numbers';
  }
  return 'understand';
}

export { wantsFullPhone };
