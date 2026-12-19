import prisma from '../../config/db.js';
import { canAccessAI } from '../../utils/moduleAccess.js';
import { indexCompanySources } from './ragIndex.js';
import { ragTableReady } from './ragStore.js';

function isLocalDatabase() {
  const url = process.env.DATABASE_URL || '';
  return /localhost|127\.0\.0\.1/.test(url);
}

export async function runLocalRagBackfill({ dryRun = true } = {}) {
  if (!isLocalDatabase()) {
    const err = new Error('RAG backfill runs only on a local database.');
    err.statusCode = 400;
    throw err;
  }
  if (!(await ragTableReady()) && !dryRun) {
    return { companies: 0, notes: 0, chunks: 0, dryRun };
  }
  const companies = await prisma.company.findMany({
    where: { status: 'ACTIVE' },
    include: { subscription: true },
  });
  let notes = 0;
  let chunks = 0;
  let used = 0;
  for (const company of companies) {
    if (!canAccessAI(company)) continue;
    used += 1;
    const result = await indexCompanySources(company.id, { dryRun });
    notes += result.notes || 0;
    chunks += result.chunks || 0;
  }
  return { companies: used, notes, chunks, dryRun };
}

export function startPexRagWorker() {
  if (!isLocalDatabase()) return null;
  const tick = () => {
    runLocalRagBackfill({ dryRun: false }).catch(() => {});
  };
  const timer = setInterval(tick, 60 * 1000);
  if (typeof timer.unref === 'function') timer.unref();
  setTimeout(tick, 4000).unref?.();
  return timer;
}
