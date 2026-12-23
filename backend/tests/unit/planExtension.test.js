import { describe, expect, it } from 'vitest';
import { extendedRenewsAt, extensionBlocker } from '../../src/utils/planExtension.js';

const now = new Date('2026-01-10T00:00:00Z');

describe('plan extension', () => {
  it('starts from now when the plan has expired', () => {
    const end = extendedRenewsAt({
      subscription: { status: 'TRIAL' },
      trialEndsAt: '2026-01-08T00:00:00Z',
      days: 5,
      now,
    });
    expect(end.toISOString()).toBe('2026-01-15T00:00:00.000Z');
  });

  it('keeps time that is still left', () => {
    const end = extendedRenewsAt({
      subscription: { status: 'ACTIVE', renewsAt: '2026-01-12T00:00:00Z' },
      days: 5,
      now,
    });
    expect(end.toISOString()).toBe('2026-01-17T00:00:00.000Z');
  });

  it('rejects bad day counts and blocked accounts', () => {
    expect(() => extendedRenewsAt({ days: 0, now })).toThrow();
    expect(() => extendedRenewsAt({ days: Number('abc'), now })).toThrow();
    expect(extensionBlocker(null)).toMatch(/No company/);
    expect(
      extensionBlocker({
        status: 'ACTIVE',
        subscriptionStatus: 'ACTIVE',
        subscription: { status: 'CANCELLED' },
      })
    ).toMatch(/cancelled/);
    expect(
      extensionBlocker({
        status: 'ACTIVE',
        subscriptionStatus: 'ACTIVE',
        subscription: { status: 'TRIAL' },
      })
    ).toBe('');
  });
});
