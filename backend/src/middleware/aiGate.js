import { canAccessAI, canAccessTierFeature } from '../utils/moduleAccess.js';

/** Require Pex AI entitlement (AI module bought by the Super Admin). */
export const requireAIAccess = (req, res, next) => {
  const company = req.user?.company;
  if (!company) {
    return res.status(403).json({ success: false, message: 'Company context required' });
  }
  if (!canAccessAI(company)) {
    return res.status(403).json({
      success: false,
      message: 'Pex AI is not active for your company. Ask your Super Admin to unlock it.',
      code: 'AI_REQUIRED',
      feature: 'ai',
      unlockPath: '/settings?unlock=ai#plan-pex-ai',
    });
  }
  next();
};

/** Soft check used by background enqueue (never throws to callers). */
export function companyHasAI(company) {
  try {
    return canAccessAI(company);
  } catch {
    return false;
  }
}

export function companyHasFeature(company, feature) {
  return canAccessTierFeature(company, feature);
}
