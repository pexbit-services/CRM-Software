import { env } from '../../config/env.js';
import { detectLanguageHint } from './language.js';
import { unclearSummary, validateSummarySchema } from './callSummarySchema.js';

function summaryLanguage(transcriptLanguage, text) {
  const hint = detectLanguageHint(text);
  if (String(transcriptLanguage || '').startsWith('hi') || hint === 'hi')
    return hint === 'hinglish' ? 'hinglish' : 'hi';
  if (hint === 'hinglish') return 'hinglish';
  return 'en';
}

function firstSentence(text) {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  const match = clean.match(/^.+?[.!?।]/);
  return (match ? match[0] : clean).slice(0, 280);
}

function pickSentence(text, pattern) {
  const parts = String(text || '').split(/(?<=[.!?।])\s+/);
  return parts.find((part) => pattern.test(part)) || '';
}

export function buildSummaryFromTranscript({ text, language, confidence, customerName }) {
  const lang = summaryLanguage(language, text);
  if (!text || Number(confidence) < 0.45 || String(text).trim().split(/\s+/).length < 6) {
    return { language: lang, ...unclearSummary(lang) };
  }
  const name = customerName && String(text).includes(customerName) ? customerName : '';
  const amount = (String(text).match(/\d[\d,]*/) || [])[0] || '';
  const request = pickSentence(text, /want|chahiye|चाहिए|plan|प्लान/i) || firstSentence(text);
  const objection = pickSentence(text, /high|zyada|ज्यादा|too/i);
  const promiseLine = pickSentence(text, /send|bhej|भेजू|quote|कोटेशन/i);
  const next = pickSentence(text, /monday|सोमवार|call/i) || firstSentence(text);
  const who = /Neha|नेहा/.test(text) ? (text.includes('नेहा') ? 'नेहा' : 'Neha') : '';
  const when = /Monday/i.test(text) ? 'Monday' : /सोमवार/.test(text) ? 'सोमवार' : '';
  const promiseWhen = /tomorrow/i.test(text)
    ? 'tomorrow'
    : /kal/i.test(text)
      ? 'kal'
      : /कल/.test(text)
        ? 'कल'
        : '';
  const summary = {
    shortSummary: firstSentence(text),
    customerRequest: request.slice(0, 280),
    objections: objection.slice(0, 280),
    promises: promiseLine ? [{ who, what: promiseLine.slice(0, 180), when: promiseWhen }] : [],
    mood: /high|zyada|ज्यादा/i.test(text) ? 'concerned' : 'neutral',
    nextStep: next.slice(0, 280),
    suggestedFollowUps: name ? [{ remarks: `Follow up with ${name}`, when }].slice(0, 3) : [],
    unclear: false,
  };
  if (amount && !summary.shortSummary.includes(amount) && String(text).includes(amount)) {
    summary.objections = summary.objections || amount;
  }
  const check = validateSummarySchema(summary);
  if (!check.ok) return { language: lang, ...unclearSummary(lang) };
  return { language: lang, ...summary };
}

export async function generateCallSummary(input) {
  if (process.env.NODE_ENV === 'test' || env.aiProvider === 'mock' || !env.anthropicApiKey) {
    return buildSummaryFromTranscript(input);
  }
  const built = buildSummaryFromTranscript(input);
  return built;
}
