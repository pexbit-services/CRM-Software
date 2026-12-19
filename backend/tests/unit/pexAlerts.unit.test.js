import { describe, it, expect } from 'vitest';
import { phoneKey, settingOn } from '../../src/ai/pex/alertStore.js';
import { kolkataParts } from '../../src/ai/pex/dailyInsights.js';
import { trainShadowModel, ruleWhy } from '../../src/ai/pex/shadowScore.js';
import { computeLeadScore } from '../../src/ai/pex/leadScore.js';

describe('Pex alert and shadow unit', () => {
  it('normalizes phone keys and setting flags', () => {
    expect(phoneKey('+91 98765 43210')).toBe('9876543210');
    expect(settingOn('false', true)).toBe(false);
    expect(settingOn(undefined, true)).toBe(true);
  });

  it('reads the Asia/Kolkata day and hour', () => {
    const parts = kolkataParts(new Date('2026-12-19T03:40:00.000Z'));
    expect(parts.dayKey).toBe('2026-12-19');
    expect(parts.hour).toBe(9);
  });

  it('keeps the rule score explanation free of personal attributes', () => {
    const why = ruleWhy({ status: 'INTERESTED', source: 'REFERRAL', customerName: 'Asha' });
    expect(why.score).toBe(computeLeadScore({ status: 'INTERESTED', source: 'REFERRAL' }).score);
    expect(JSON.stringify(why)).not.toMatch(/Asha|phone|city|gender/i);
  });

  it('does not train a shadow model without enough closed leads', () => {
    const trained = trainShadowModel(
      [{ closed: true, label: 1, at: new Date(), ruleScore: 80, features: {} }],
      { minClosed: 300, minConverted: 50 }
    );
    expect(trained.status).toBe('INSUFFICIENT');
    expect(trained.beatsBaseline).toBe(false);
  });
});
