const REQUIRED = ['shortSummary', 'customerRequest', 'objections', 'mood', 'nextStep'];

export function validateSummarySchema(summary) {
  if (!summary || typeof summary !== 'object') return { ok: false, error: 'Summary is missing' };
  for (const key of REQUIRED) {
    if (typeof summary[key] !== 'string') return { ok: false, error: 'Summary is incomplete' };
  }
  if (!Array.isArray(summary.promises)) return { ok: false, error: 'Summary is incomplete' };
  if (!Array.isArray(summary.suggestedFollowUps) || summary.suggestedFollowUps.length > 3) {
    return { ok: false, error: 'Summary is incomplete' };
  }
  return { ok: true };
}

function tokensFrom(summary) {
  const blob = [
    summary.shortSummary,
    summary.customerRequest,
    summary.objections,
    summary.mood,
    summary.nextStep,
    ...(summary.promises || []).map((row) =>
      typeof row === 'string' ? row : `${row?.who || ''} ${row?.what || ''} ${row?.when || ''}`
    ),
    ...(summary.suggestedFollowUps || []).map((row) =>
      typeof row === 'string' ? row : `${row?.remarks || ''} ${row?.when || ''}`
    ),
  ].join(' ');
  const names = blob.match(/\b[A-Z][a-z]{2,}\b/g) || [];
  const amounts = blob.match(/(?:₹\s*)?\d[\d,]*(?:\.\d+)?/g) || [];
  return { names: [...new Set(names)], amounts: [...new Set(amounts)] };
}

const IGNORE_NAMES = new Set([
  'The',
  'This',
  'Call',
  'Customer',
  'Agent',
  'Follow',
  'English',
  'Hindi',
  'Hinglish',
  'Transcript',
  'Please',
  'Next',
]);

export function summaryFactsExistInTranscript(summary, transcript) {
  const text = String(transcript || '');
  const lower = text.toLowerCase();
  const { names, amounts } = tokensFrom(summary || {});
  for (const name of names) {
    if (IGNORE_NAMES.has(name)) continue;
    if (!lower.includes(name.toLowerCase())) return { ok: false, missing: name };
  }
  for (const amount of amounts) {
    const raw = amount.replace(/[₹,\s]/g, '');
    if (!raw) continue;
    const compact = text.replace(/,/g, '');
    if (!compact.includes(raw) && !text.includes(amount)) return { ok: false, missing: amount };
  }
  return { ok: true };
}

export function unclearSummary(language = 'en') {
  const line =
    language === 'hi'
      ? 'ट्रांसक्रिप्ट साफ़ नहीं है, इसलिए इस कॉल का सार नहीं बना सकते।'
      : language === 'hinglish'
        ? 'Transcript clear nahi hai, isliye is call ka summary nahi bana sakte.'
        : 'The transcript is unclear, so this call cannot be summarized.';
  return {
    shortSummary: line,
    customerRequest: '',
    objections: '',
    promises: [],
    mood: '',
    nextStep: '',
    suggestedFollowUps: [],
    unclear: true,
  };
}
