import { describe, it, expect } from 'vitest';
import { planCountdown, planValidityEnd, planValidityLabel } from '../../src/utils/planValidity';

describe('plan validity countdown', () => {
  it('labels a trial as Free Plan', () => {
    const user = {
      subscriptionStatus: 'PENDING',
      subscription: { status: 'TRIAL', renewsAt: '2026-12-29T00:00:00.000Z' },
      company: { trialEndsAt: '2026-12-29T00:00:00.000Z', plan: 'STARTER' },
    };
    expect(planValidityLabel(user)).toBe('Free Plan valid till');
    expect(planValidityEnd(user).free).toBe(true);
  });

  it('labels a paid plan with its own validity', () => {
    const user = {
      subscriptionStatus: 'ACTIVE',
      plan: 'PROFESSIONAL',
      subscription: { status: 'ACTIVE', renewsAt: '2027-03-19T00:00:00.000Z' },
      company: { plan: 'PROFESSIONAL' },
    };
    expect(planValidityLabel(user)).toBe('Professional Plan valid till');
    expect(planValidityEnd(user).free).toBe(false);
  });

  it('keeps the free end tied to the account trial instant', () => {
    const user = {
      subscriptionStatus: 'ACTIVE',
      trialEndsAt: '2026-12-29T12:13:16.763Z',
      subscription: { status: 'TRIAL', renewsAt: '2026-12-31T00:00:00.000Z' },
      company: { trialEndsAt: '2026-12-29T12:13:16.763Z' },
    };
    expect(planValidityEnd(user).endsAt).toBe('2026-12-29T12:13:16.763Z');
    expect(planValidityLabel(user)).toBe('Free Plan valid till');
  });

  it('counts minutes and seconds until the end time', () => {
    const now = Date.parse('2026-12-19T10:00:00.000Z');
    const ends = '2026-12-19T10:02:05.000Z';
    expect(planCountdown(ends, now)).toMatchObject({
      expired: false,
      days: 0,
      hours: 0,
      minutes: 2,
      seconds: 5,
    });
  });
});
