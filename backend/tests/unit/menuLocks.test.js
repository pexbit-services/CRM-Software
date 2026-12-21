import { describe, it, expect } from 'vitest';
import { canAccessAI, canAccessTierFeature } from '../../src/utils/moduleAccess.js';

function workspace(modules, billingCycleMonths = 3) {
  return {
    plan: 'PROFESSIONAL',
    subscription: { modules, tier: 'PROFESSIONAL', billingCycleMonths },
  };
}

const LEADS_MENUS = ['leads', 'allocations', 'rechurn', 'follow-ups', 'recurringFollowUps'];
const CALL_MENUS = ['calls', 'callBridge'];
const MESSAGE_MENUS = ['gmailInbox', 'whatsappTemplates', 'emailTemplates'];
const DESK_MENUS = ['emailTemplates', 'analytics', 'reports', 'requestReports', 'employees'];

describe('menu locks', () => {
  it('keeps Leads-only on lead work and locks AI, calls, messages, and calendar', () => {
    const company = workspace(['LEADS'], 12);
    for (const feature of LEADS_MENUS) {
      expect(canAccessTierFeature(company, feature)).toBe(true);
    }
    expect(canAccessAI(company)).toBe(false);
    expect(canAccessTierFeature(company, 'calendar')).toBe(false);
    for (const feature of [...CALL_MENUS, ...MESSAGE_MENUS, ...DESK_MENUS]) {
      expect(canAccessTierFeature(company, feature)).toBe(false);
    }
  });

  it('enables only call menus on an IVR-only plan and keeps AI locked', () => {
    const company = workspace(['IVR'], 6);
    expect(canAccessAI(company)).toBe(false);
    for (const feature of CALL_MENUS) {
      expect(canAccessTierFeature(company, feature)).toBe(true);
    }
    expect(canAccessTierFeature(company, 'interactions')).toBe(true);
    for (const feature of [...LEADS_MENUS, 'calendar', ...MESSAGE_MENUS, ...DESK_MENUS]) {
      expect(canAccessTierFeature(company, feature)).toBe(false);
    }
  });

  it('unlocks every desk menu on Leads + IVR', () => {
    const company = workspace(['LEADS', 'IVR'], 3);
    for (const feature of [
      ...LEADS_MENUS,
      ...CALL_MENUS,
      'calendar',
      'interactions',
      ...MESSAGE_MENUS,
      ...DESK_MENUS,
    ]) {
      expect(canAccessTierFeature(company, feature)).toBe(true);
    }
    expect(canAccessAI(company)).toBe(false);
  });

  it('unlocks Email, Analytics, Request Reports, and Team when AI is entitled', () => {
    const company = workspace(['LEADS', 'IVR'], 6);
    expect(canAccessAI(company)).toBe(true);
    for (const feature of DESK_MENUS) {
      expect(canAccessTierFeature(company, feature)).toBe(true);
    }
  });
});
