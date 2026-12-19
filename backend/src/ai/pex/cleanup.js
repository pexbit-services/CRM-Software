import prisma from '../../config/db.js';
import { env } from '../../config/env.js';

export async function cleanupExpiredConversations() {
  const days = Number(env.aiConversationRetentionDays) || 30;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  await prisma.aiConversation.deleteMany({ where: { updatedAt: { lt: cutoff } } });
}

export function startAiConversationCleanup() {
  const dayMs = 24 * 60 * 60 * 1000;
  const timer = setInterval(() => {
    cleanupExpiredConversations().catch((err) => {
      console.error('[Pex AI] conversation cleanup failed', err?.message || 'error');
    });
  }, dayMs);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}
