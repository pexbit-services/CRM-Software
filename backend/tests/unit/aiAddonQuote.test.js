import { describe, it, expect } from 'vitest';
import { AI_ADDON_MONTHLY_INR, aiAddonQuote } from '../../src/constants/plans.js';

describe('Pex AI add-on quote', () => {
  it('charges 9999 plus 18% GST', () => {
    expect(AI_ADDON_MONTHLY_INR).toBe(9999);
    const quote = aiAddonQuote();
    expect(quote.base).toBe(9999);
    expect(quote.gstPercent).toBe(18);
    expect(quote.gst).toBe(1799.82);
    expect(quote.total).toBe(11798.82);
    expect(quote.amountPaise).toBe(1179882);
  });
});
