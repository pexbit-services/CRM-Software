import prisma from '../../config/db.js';
import { env } from '../../config/env.js';
import { canAccessAI } from '../../utils/moduleAccess.js';
import { assertModelEffortAllowed, runStartupHealthCheck } from './registry.js';

const hits = new Map();
const GENERIC =
  'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).';

function monthStart() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

export async function enforcePexGate(req, { modelKey, effortKey } = {}) {
  runStartupHealthCheck();
  const user = req.user;
  if (!user) {
    return { status: 401, message: 'Authentication required' };
  }
  if (!canAccessAI(user.company)) {
    return {
      status: 403,
      message: 'Pex AI is not active for your company. Ask your Super Admin to unlock it.',
    };
  }
  if (!['SUPER_ADMIN', 'MANAGER', 'SALES_EMPLOYEE'].includes(user.role)) {
    return {
      status: 403,
      message: 'Pex AI is not active for your company. Ask your Super Admin to unlock it.',
    };
  }

  const sub = user.company?.subscription;
  if (modelKey || effortKey) {
    const allowed = assertModelEffortAllowed({
      modelKey: modelKey || 'standard',
      effortKey: effortKey || 'medium',
      role: user.role,
      proAccess: sub?.aiProAccess || 'admins',
    });
    if (allowed.busy) {
      console.error('[Pex AI] request failed', {
        class: 'ModelUnavailable',
        status: 503,
        message: 'selected model is not configured',
      });
      return { status: 503, message: GENERIC };
    }
    if (!allowed.ok) return { status: 403, message: allowed.message };
  }

  const limit =
    sub?.aiMonthlyCreditLimit ||
    sub?.aiCreditsMonthly ||
    Number(env.aiDefaultMonthlyCredits) ||
    500;
  const used = await prisma.aiUsage.aggregate({
    where: {
      companyId: user.companyId,
      createdAt: { gte: monthStart() },
      status: { in: ['ok', 'stopped'] },
    },
    _sum: { creditsUsed: true },
  });
  if ((used._sum.creditsUsed || 0) >= limit) {
    return {
      status: 429,
      message: "This month's Pex AI limit is reached. Your Super Admin can add more.",
    };
  }

  const windowMs = 60 * 1000;
  const max = Number(env.aiUserRateLimitPerMin) || 20;
  const now = Date.now();
  const recent = (hits.get(user.id) || []).filter((at) => now - at < windowMs);
  if (recent.length >= max) {
    console.error('[Pex AI] request failed', {
      class: 'RateLimit',
      status: 429,
      message: 'user rate limit reached',
    });
    return { status: 429, message: GENERIC };
  }
  recent.push(now);
  hits.set(user.id, recent);
  return null;
}

export function resetPexRateLimit() {
  hits.clear();
}
