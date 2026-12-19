import { describe, it, expect } from 'vitest';
import {
  summaryFactsExistInTranscript,
  validateSummarySchema,
} from '../../src/ai/pex/callSummarySchema.js';
import { buildSummaryFromTranscript } from '../../src/ai/pex/callSummaryGenerate.js';
import fixtures from '../fixtures/pex-call-transcripts.json' with { type: 'json' };

describe('Pex call summary unit', () => {
  it('accepts a complete summary schema', () => {
    expect(
      validateSummarySchema({
        shortSummary: 'Kiran asked about the plan.',
        customerRequest: 'annual plan',
        objections: 'price',
        promises: [],
        mood: 'neutral',
        nextStep: 'call Monday',
        suggestedFollowUps: [],
      }).ok
    ).toBe(true);
  });

  it('rejects a summary name that is not in the transcript', () => {
    const check = summaryFactsExistInTranscript(
      {
        shortSummary: 'Rohit asked for a discount.',
        customerRequest: '',
        objections: '',
        promises: [],
        mood: '',
        nextStep: '',
        suggestedFollowUps: [],
      },
      fixtures.en.text
    );
    expect(check.ok).toBe(false);
  });

  it('builds Hindi, English and Hinglish summaries only from transcript facts', () => {
    for (const [key, name] of [
      ['en', 'Kiran'],
      ['hinglish', 'Kiran'],
      ['hi', 'किरण'],
    ]) {
      const summary = buildSummaryFromTranscript({
        text: fixtures[key].text,
        language: fixtures[key].language,
        confidence: fixtures[key].confidence,
        customerName: name,
      });
      expect(summary.unclear).toBe(false);
      expect(summaryFactsExistInTranscript(summary, fixtures[key].text).ok).toBe(true);
    }
  });
});
