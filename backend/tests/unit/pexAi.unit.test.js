import { describe, it, expect } from 'vitest';
import { resolveDateRange } from '../../src/ai/pex/dates.js';
import {
  detectLanguageHint,
  disclaimerFor,
  stepText,
  normalizePersonName,
} from '../../src/ai/pex/language.js';
import { formatInr, maskPhoneLast4 } from '../../src/ai/pex/format.js';
import { validateToolInput } from '../../src/ai/pex/tools.js';
import { creditsFromTokens } from '../../src/ai/pex/credits.js';
import { verifyGrounding } from '../../src/ai/pex/grounding.js';
import { canAccessAI } from '../../src/utils/moduleAccess.js';
import { assertModelEffortAllowed, runStartupHealthCheck } from '../../src/ai/pex/registry.js';
import { enforcePexGate } from '../../src/ai/pex/gate.js';
import { pexDisclaimer, detectPexLanguage } from '../../../frontend/src/utils/pexAiCopy.js';

describe('Pex AI unit', () => {
  it('resolves IST date ranges including week and month boundaries', () => {
    const now = new Date('2026-03-01T20:00:00.000Z');
    const today = resolveDateRange('today', {}, now);
    expect(today.from.toISOString()).toBe('2026-03-01T18:30:00.000Z');
    const week = resolveDateRange('this_week', {}, new Date('2026-03-04T06:00:00.000Z'));
    expect(week.from.toISOString()).toBe('2026-03-01T18:30:00.000Z');
    const month = resolveDateRange('last_month', {}, now);
    expect(month.from.toISOString()).toBe('2026-01-31T18:30:00.000Z');
  });

  it('detects Hindi, English and Hinglish', () => {
    expect(detectLanguageHint('आज कितने फॉलो-अप बाकी हैं')).toBe('hi');
    expect(detectLanguageHint('aaj kitne follow-up baaki hain')).toBe('hinglish');
    expect(detectLanguageHint('How many follow-ups are left today?')).toBe('en');
    expect(detectPexLanguage('aaj kitne follow-up baaki hain')).toBe('hinglish');
  });

  it('formats rupees with Indian grouping and masks phones', () => {
    expect(formatInr(150000)).toBe('₹1,50,000');
    expect(maskPhoneLast4('9876543210')).toBe('•••• 3210');
  });

  it('validates tool input and rejects unknown ranges', () => {
    expect(validateToolInput('dashboard_summary', { range: 'today' }).ok).toBe(true);
    expect(validateToolInput('dashboard_summary', { range: 'someday' }).ok).toBe(false);
    expect(validateToolInput('nope', {}).ok).toBe(false);
  });

  it('calculates credits from tokens and model rates', () => {
    expect(creditsFromTokens('standard', 120, 40)).toBe(1);
    expect(creditsFromTokens('pro', 2000, 2000)).toBeGreaterThan(
      creditsFromTokens('lite', 2000, 2000)
    );
  });

  it('normalizes Devanagari and Roman names', () => {
    expect(normalizePersonName('Kiran')).toBe('kiran');
    expect(normalizePersonName('किरण')).toContain('k');
  });

  it('unlocks AI for a bought module or a Leads + IVR 6- or 12-month plan', () => {
    expect(canAccessAI({ subscription: { modules: ['LEADS', 'AI'] } })).toBe(true);
    expect(
      canAccessAI({ subscription: { modules: ['LEADS', 'IVR'], billingCycleMonths: 6 } })
    ).toBe(true);
    expect(
      canAccessAI({ subscription: { modules: ['LEADS', 'IVR'], billingCycleMonths: 12 } })
    ).toBe(true);
    expect(
      canAccessAI({ subscription: { modules: ['LEADS', 'IVR'], billingCycleMonths: 3 } })
    ).toBe(false);
    expect(canAccessAI({ subscription: { modules: ['LEADS'], billingCycleMonths: 12 } })).toBe(
      false
    );
    expect(canAccessAI({ subscription: { modules: ['IVR'], billingCycleMonths: 12 } })).toBe(false);
  });

  it('localizes the disclaimer and step text', () => {
    expect(disclaimerFor('en')).toBe(
      'Pex AI can make mistakes. Please re-check important information.'
    );
    expect(pexDisclaimer('hi')).toContain('गलती');
    expect(pexDisclaimer('hinglish')).toContain('galti');
    expect(stepText('en', 'understand')).toBe('Understanding your question');
    expect(stepText('hi', 'write')).toContain('जवाब');
    expect(stepText('hinglish', 'numbers')).toContain('Numbers');
  });

  it('checks that answer numbers and names appear in tool results', () => {
    const ok = verifyGrounding('I found 2 records. Kiran', [
      { result: { count: 2, name: 'Kiran' } },
    ]);
    expect(ok.ok).toBe(true);
    const bad = verifyGrounding('Kiran has 9 calls', [{ result: { count: 2, name: 'Kiran' } }]);
    expect(bad.ok).toBe(false);
  });

  it('refuses Pro and Max for roles that are not allowed', () => {
    runStartupHealthCheck();
    expect(
      assertModelEffortAllowed({
        modelKey: 'pro',
        effortKey: 'medium',
        role: 'SALES_EMPLOYEE',
        proAccess: 'admins',
      }).ok
    ).toBe(false);
    expect(
      assertModelEffortAllowed({
        modelKey: 'standard',
        effortKey: 'max',
        role: 'SALES_EMPLOYEE',
        proAccess: 'everyone',
      }).ok
    ).toBe(true);
  });

  it('does not report a missing model configuration as busy', async () => {
    const previous = {
      lite: process.env.PEX_MODEL_LITE,
      standard: process.env.PEX_MODEL_STANDARD,
      pro: process.env.PEX_MODEL_PRO,
    };
    process.env.PEX_MODEL_LITE = '';
    process.env.PEX_MODEL_STANDARD = '';
    process.env.PEX_MODEL_PRO = '';
    try {
      const gate = await enforcePexGate(
        {
          user: {
            id: 'user-missing-model',
            role: 'SUPER_ADMIN',
            companyId: 'company-missing-model',
            company: { subscription: { modules: ['AI'] } },
          },
        },
        { modelKey: 'standard', effortKey: 'medium' }
      );
      expect(gate.status).toBe(503);
      expect(gate.message).toBe(
        'Something went wrong. Please try again later or contact Pexbit (infopexbit@gmail.com).'
      );
    } finally {
      process.env.PEX_MODEL_LITE = previous.lite;
      process.env.PEX_MODEL_STANDARD = previous.standard;
      process.env.PEX_MODEL_PRO = previous.pro;
      runStartupHealthCheck();
    }
  });
});
