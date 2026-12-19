import { createHash } from 'crypto';
import { detectLanguageHint } from './language.js';

const WORD_TARGET = 280;
const WORD_OVERLAP = 40;

const SECRETISH =
  /(password|passwd|otp|token|secret|api[_-]?key|cvv|card number|upi pin)\s*[:=]?\s*\S+/gi;
const LONG_PHONE = /\+?\d[\d\s\-()]{8,}\d/g;
const PAYMENT = /\b(?:\d[ -]*?){13,19}\b/g;

export function redactForIndex(text) {
  return String(text || '')
    .replace(SECRETISH, '[redacted]')
    .replace(PAYMENT, '[redacted]')
    .replace(LONG_PHONE, '[phone]')
    .replace(/\s+/g, ' ')
    .trim();
}

export function hashText(text) {
  return createHash('sha256')
    .update(String(text || ''))
    .digest('hex');
}

export function chunkText(text) {
  const clean = redactForIndex(text);
  if (!clean) return [];
  const words = clean.split(' ').filter(Boolean);
  if (words.length <= 400) return [clean];
  const chunks = [];
  let start = 0;
  while (start < words.length) {
    const end = Math.min(words.length, start + WORD_TARGET);
    chunks.push(words.slice(start, end).join(' '));
    if (end >= words.length) break;
    start = Math.max(end - WORD_OVERLAP, start + 1);
  }
  return chunks;
}

export function languageOf(text) {
  return detectLanguageHint(text);
}

const STOP = new Set([
  'the',
  'and',
  'for',
  'about',
  'your',
  'this',
  'that',
  'what',
  'with',
  'from',
  'have',
  'search',
  'notes',
  'note',
  'please',
]);

function contentTokens(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !STOP.has(word));
}

export function sharesContentToken(query, text) {
  const wanted = contentTokens(query);
  if (!wanted.length) return false;
  const hay = contentTokens(text);
  return wanted.some((word) => hay.some((hit) => hit.includes(word) || word.includes(hit)));
}
