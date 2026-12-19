import { normalizeModules, normalizeTier } from '../constants/plans.js';

const TIER_FEATURES = {
  STARTER: ['dashboard', 'leads', 'follow-ups', 'settings', 'employees'],
  PROFESSIONAL: [
    'dashboard',
    'leads',
    'follow-ups',
    'employees',
    'calls',
    'reports',
    'settings',
    'emailAlerts',
  ],
  ENTERPRISE: [
    'dashboard',
    'leads',
    'follow-ups',
    'employees',
    'calls',
    'reports',
    'settings',
    'emailAlerts',
    'aiAdvisor',
  ],
};

/** Resolve subscription-like object from company (relation or legacy fields). */
export function getSubscriptionSnapshot(company) {
  const sub = company?.subscription;
  if (sub) {
    return {
      modules: normalizeModules(sub.modules),
      tier: normalizeTier(sub.tier || company.plan),
      billingCycleMonths: sub.billingCycleMonths || 3,
      status: sub.status || 'TRIAL',
      renewsAt: sub.renewsAt,
      pricePerMonth: sub.pricePerMonth,
    };
  }
  // Legacy fallback before backfill
  const plan = normalizeTier(company?.plan);
  const modules = plan === 'STARTER' ? ['LEADS'] : ['LEADS', 'IVR'];
  return {
    modules,
    tier: plan,
    billingCycleMonths: 3,
    status: company?.paidAt ? 'ACTIVE' : 'TRIAL',
    renewsAt: company?.trialEndsAt,
    pricePerMonth: null,
  };
}

export function canAccessLeads(company) {
  return getSubscriptionSnapshot(company).modules.includes('LEADS');
}

export function canAccessIVR(company) {
  const sub = getSubscriptionSnapshot(company);
  if (sub.modules.includes('IVR')) return true;
  const status = company?.ivrIntegration?.status;
  return status === 'CONNECTED';
}

/**
 * Pex AI is on when the workspace bought the AI module, or when the selected
 * plan is Leads + IVR on a 6- or 12-month cycle (the plan card marks AI included).
 * A Leads-only plan does not include AI. Any seat on an entitled workspace can use AI.
 */
export function canAccessAI(company) {
  const s = getSubscriptionSnapshot(company);
  if (s.modules.includes('AI')) return true;
  const combo = s.modules.includes('LEADS') && s.modules.includes('IVR');
  const includedCycle = s.billingCycleMonths === 6 || s.billingCycleMonths === 12;
  return combo && includedCycle;
}

export function canAccessTierFeature(company, feature) {
  if (feature === 'aiAdvisor' || feature === 'ai') {
    return canAccessAI(company);
  }
  const { tier } = getSubscriptionSnapshot(company);
  const list = TIER_FEATURES[tier] || TIER_FEATURES.STARTER;

  if (
    feature === 'emailTemplates' ||
    feature === 'analytics' ||
    feature === 'reports' ||
    feature === 'requestReports' ||
    feature === 'employees'
  ) {
    return false;
  }
  if (
    feature === 'leads' ||
    feature === 'allocations' ||
    feature === 'gmailInbox' ||
    feature === 'rechurn' ||
    feature === 'whatsappTemplates'
  ) {
    return true;
  }
  if (feature === 'follow-ups' || feature === 'calendar' || feature === 'recurringFollowUps') {
    return canAccessLeads(company);
  }
  if (feature === 'interactions') {
    return canAccessLeads(company) || canAccessIVR(company);
  }
  // Buying the IVR module unlocks Call Bridge + call history (even on Starter).
  if (feature === 'calls' || feature === 'callBridge') {
    return canAccessIVR(company);
  }
  return list.includes(feature);
}

export function planHasEmailAlerts(companyOrPlan) {
  if (typeof companyOrPlan === 'string') {
    return companyOrPlan === 'PROFESSIONAL' || companyOrPlan === 'ENTERPRISE';
  }
  return canAccessTierFeature(companyOrPlan, 'emailAlerts');
}
