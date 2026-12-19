import prisma from '../../config/db.js';
import { canAccessAI } from '../../utils/moduleAccess.js';
import { env } from '../../config/env.js';

let tableReady = null;

export function callSummaryLocalWritesAllowed() {
  const url = process.env.DATABASE_URL || '';
  return /localhost|127\.0\.0\.1/.test(url);
}

export async function callSummaryTablesReady() {
  if (tableReady === true) return true;
  try {
    const rows = await prisma.$queryRaw`
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'pex_call_summaries'
      LIMIT 1
    `;
    tableReady = rows.length > 0;
    return tableReady;
  } catch {
    tableReady = false;
    return false;
  }
}

export function resetCallSummaryTableCache() {
  tableReady = null;
}

export function monthStart(now = new Date()) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function loadCallSummarySetting(companyId) {
  if (!(await callSummaryTablesReady()) || !companyId) {
    return {
      enabled: false,
      minutesUsed: 0,
      monthlyMinuteCap: Number(env.pexCallSummaryMonthlyMinutes) || 1000,
    };
  }
  const row = await prisma.pexCallSummarySetting.findUnique({ where: { companyId } });
  const cap = row?.monthlyMinuteCap || Number(env.pexCallSummaryMonthlyMinutes) || 1000;
  const resetAt = row?.minutesResetAt ? new Date(row.minutesResetAt) : null;
  const stale = !resetAt || resetAt < monthStart();
  return {
    enabled: row?.enabled === true,
    minutesUsed: stale ? 0 : row?.minutesUsed || 0,
    monthlyMinuteCap: cap,
    stale,
  };
}

export async function companyCanSummarize(companyId) {
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { subscription: true },
  });
  if (!canAccessAI(company)) return false;
  const setting = await loadCallSummarySetting(companyId);
  return setting.enabled === true;
}
