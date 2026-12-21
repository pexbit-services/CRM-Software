import { describe, it, expect } from 'vitest';
import { hasWorkspaceAccess, trialEndsAtFor } from '../../src/utils/subscriptionAccess.js';

describe('free trial window', () => {
  it('ends 10 days after workspace creation at the same clock time', () => {
    const createdAt = '2026-12-19T12:13:16.763Z';
    expect(trialEndsAtFor({ createdAt }).toISOString()).toBe('2026-12-29T12:13:16.763Z');
  });

  it('locks an unpaid workspace after that instant', () => {
    const company = {
      status: 'ACTIVE',
      subscriptionStatus: 'ACTIVE',
      createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000 - 1000).toISOString(),
      subscription: { status: 'TRIAL', renewsAt: new Date(Date.now() + 86400000).toISOString() },
    };
    expect(hasWorkspaceAccess(company)).toBe(false);
  });

  it('keeps a paid workspace open after the free window', () => {
    const company = {
      status: 'ACTIVE',
      subscriptionStatus: 'ACTIVE',
      createdAt: new Date(Date.now() - 40 * 24 * 60 * 60 * 1000).toISOString(),
      paidAt: new Date().toISOString(),
      subscription: {
        status: 'ACTIVE',
        renewsAt: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      },
    };
    expect(hasWorkspaceAccess(company)).toBe(true);
  });
});
