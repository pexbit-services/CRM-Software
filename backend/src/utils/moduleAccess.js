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

function hasComboModules(company) {
  const modules = getSubscriptionSnapshot(company).modules;
  return modules.includes('LEADS') && modules.includes('IVR');
}

/** Email, Analytics, Request Reports, and Team open on Leads + IVR, or when Pex AI is entitled. */
function hasDeskMenus(company) {
  return hasComboModules(company) || canAccessAI(company);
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
    return hasDeskMenus(company);
  }
  if (feature === 'gmailInbox' || feature === 'whatsappTemplates') {
    return hasComboModules(company);
  }
  if (feature === 'leads' || feature === 'allocations' || feature === 'rechurn') {
    return canAccessLeads(company);
  }
  if (feature === 'follow-ups' || feature === 'recurringFollowUps') {
    return canAccessLeads(company);
  }
  if (feature === 'calendar') {
    return hasComboModules(company);
  }
  if (feature === 'interactions') {
    return canAccessLeads(company) || getSubscriptionSnapshot(company).modules.includes('IVR');
  }
  if (feature === 'calls' || feature === 'callBridge') {
    return getSubscriptionSnapshot(company).modules.includes('IVR');
  }
  return list.includes(feature);
}

export function planHasEmailAlerts(companyOrPlan) {
  if (typeof companyOrPlan === 'string') {
    return companyOrPlan === 'PROFESSIONAL' || companyOrPlan === 'ENTERPRISE';
  }
  return canAccessTierFeature(companyOrPlan, 'emailAlerts');
}
