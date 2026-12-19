/**
 * Multilingual embedding interface.
 * Tests and local mock use a deterministic vector. Live calls stay behind this module.
 */
import { env } from '../../config/env.js';
import { embedTexts, isAiInferenceReady } from '../inferenceClient.js';

export const EMBED_DIM = 384;

const LEXICON = {
  ग्राहक: 'customer',
  कस्टमर: 'customer',
  customer: 'customer',
  कल: 'tomorrow',
  kal: 'tomorrow',
  tomorrow: 'tomorrow',
  कॉलबैक: 'callback',
  callback: 'callback',
  कॉल: 'call',
  call: 'call',
  मांगा: 'asked',
  maanga: 'asked',
  asked: 'asked',
  कीमत: 'price',
  keemat: 'price',
  price: 'price',
  फॉलो: 'follow',
  follow: 'follow',
  नोट: 'note',
  note: 'note',
  notes: 'note',
};

function useMockEmbed() {
  return process.env.NODE_ENV === 'test' || env.aiProvider === 'mock' || !isAiInferenceReady();
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => LEXICON[word] || word);
}

function hashToken(token) {
  let h = 2166136261;
  for (let i = 0; i < token.length; i += 1) {
    h ^= token.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function l2normalize(vec) {
  let sum = 0;
  for (const n of vec) sum += n * n;
  const norm = Math.sqrt(sum) || 1;
  return vec.map((n) => n / norm);
}

export function mockEmbedOne(text) {
  const vec = new Array(EMBED_DIM).fill(0);
  const tokens = tokenize(text);
  for (const token of tokens) {
    const h = hashToken(token);
    vec[h % EMBED_DIM] += 1;
    vec[(h >>> 8) % EMBED_DIM] += 0.35;
    for (let i = 0; i < token.length - 2; i += 1) {
      const gram = token.slice(i, i + 3);
      vec[hashToken(gram) % EMBED_DIM] += 0.15;
    }
  }
  return l2normalize(vec);
}

export const SIG_DIM = 32;

export function projectSignature(vec) {
  const out = new Array(SIG_DIM).fill(0);
  for (let i = 0; i < (vec || []).length; i += 1) {
    const sign = i % 2 === 0 ? 1 : -1;
    out[i % SIG_DIM] += (Number(vec[i]) || 0) * sign;
  }
  return out;
}

export function cosineSimilarity(a, b) {
  const n = Math.min(a?.length || 0, b?.length || 0);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i += 1) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (!na || !nb) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

export async function embedPassages(texts) {
  const list = (texts || []).map((text) => String(text || ''));
  if (!list.length) return [];
  if (useMockEmbed()) return list.map((text) => mockEmbedOne(text));
  const { embeddings } = await embedTexts(list);
  return (embeddings || []).map((row) => {
    const vec = Array.isArray(row) ? row.map(Number) : [];
    if (vec.length === EMBED_DIM) return l2normalize(vec);
    return mockEmbedOne(list[0] || '');
  });
}
