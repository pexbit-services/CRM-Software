import { describe, it, expect } from 'vitest';
import { canAccessFeatureForUser } from '../../src/utils/planAccess';

const user = {
  plan: 'PROFESSIONAL',
  tier: 'PROFESSIONAL',
  modules: ['IVR'],
  subscription: { modules: ['IVR'], tier: 'PROFESSIONAL', billingCycleMonths: 6 },
};

describe('menu locks', () => {
  it('unlocks customer and message menus', () => {
    expect(canAccessFeatureForUser(user, 'leads')).toBe(true);
    expect(canAccessFeatureForUser(user, 'allocations')).toBe(true);
    expect(canAccessFeatureForUser(user, 'rechurn')).toBe(true);
    expect(canAccessFeatureForUser(user, 'gmailInbox')).toBe(true);
    expect(canAccessFeatureForUser(user, 'whatsappTemplates')).toBe(true);
  });

  it('locks email, analytics, reports, and team', () => {
    expect(canAccessFeatureForUser(user, 'emailTemplates')).toBe(false);
    expect(canAccessFeatureForUser(user, 'analytics')).toBe(false);
    expect(canAccessFeatureForUser(user, 'reports')).toBe(false);
    expect(canAccessFeatureForUser(user, 'employees')).toBe(false);
  });
});
