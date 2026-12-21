import { describe, it, expect } from 'vitest';
import { canAccessFeatureForUser, userCanAccessAI } from '../../src/utils/planAccess';

function user(modules, billingCycleMonths = 3) {
  return {
    plan: 'PROFESSIONAL',
    tier: 'PROFESSIONAL',
    modules,
    billingCycleMonths,
    subscription: { modules, tier: 'PROFESSIONAL', billingCycleMonths },
  };
}

describe('menu locks', () => {
  it('locks AI, calls, messages, and calendar on a Leads-only plan', () => {
    const leads = user(['LEADS'], 12);
    expect(canAccessFeatureForUser(leads, 'leads')).toBe(true);
    expect(canAccessFeatureForUser(leads, 'follow-ups')).toBe(true);
    expect(userCanAccessAI(leads)).toBe(false);
    expect(canAccessFeatureForUser(leads, 'callBridge')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'gmailInbox')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'whatsappTemplates')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'emailTemplates')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'calendar')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'analytics')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'reports')).toBe(false);
    expect(canAccessFeatureForUser(leads, 'employees')).toBe(false);
  });

  it('enables calls and locks the rest on an IVR-only plan', () => {
    const ivr = user(['IVR'], 6);
    expect(userCanAccessAI(ivr)).toBe(false);
    expect(canAccessFeatureForUser(ivr, 'callBridge')).toBe(true);
    expect(canAccessFeatureForUser(ivr, 'leads')).toBe(false);
    expect(canAccessFeatureForUser(ivr, 'gmailInbox')).toBe(false);
    expect(canAccessFeatureForUser(ivr, 'calendar')).toBe(false);
    expect(canAccessFeatureForUser(ivr, 'employees')).toBe(false);
  });

  it('unlocks desk menus on Leads + IVR, including the AI-included plan', () => {
    const combo = user(['LEADS', 'IVR'], 6);
    expect(userCanAccessAI(combo)).toBe(true);
    expect(canAccessFeatureForUser(combo, 'gmailInbox')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'whatsappTemplates')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'emailTemplates')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'analytics')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'reports')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'employees')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'calendar')).toBe(true);
    expect(canAccessFeatureForUser(combo, 'callBridge')).toBe(true);
  });
});
