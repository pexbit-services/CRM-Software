import { describe, it, expect } from 'vitest';
import { canAccessTierFeature } from '../../src/utils/moduleAccess.js';

const workspace = {
  plan: 'PROFESSIONAL',
  subscription: { modules: ['IVR'], tier: 'PROFESSIONAL', billingCycleMonths: 6 },
};

describe('menu locks', () => {
  it('unlocks customer and message menus', () => {
    expect(canAccessTierFeature(workspace, 'leads')).toBe(true);
    expect(canAccessTierFeature(workspace, 'allocations')).toBe(true);
    expect(canAccessTierFeature(workspace, 'rechurn')).toBe(true);
    expect(canAccessTierFeature(workspace, 'gmailInbox')).toBe(true);
    expect(canAccessTierFeature(workspace, 'whatsappTemplates')).toBe(true);
  });

  it('locks email, analytics, reports, and team', () => {
    expect(canAccessTierFeature(workspace, 'emailTemplates')).toBe(false);
    expect(canAccessTierFeature(workspace, 'analytics')).toBe(false);
    expect(canAccessTierFeature(workspace, 'reports')).toBe(false);
    expect(canAccessTierFeature(workspace, 'requestReports')).toBe(false);
    expect(canAccessTierFeature(workspace, 'employees')).toBe(false);
  });
});
