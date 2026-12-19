import { describe, it, expect } from 'vitest';
import { chunkText, redactForIndex } from '../../src/ai/pex/ragText.js';
import { cosineSimilarity, mockEmbedOne } from '../../src/ai/pex/ragEmbed.js';
import { validateToolInput } from '../../src/ai/pex/tools.js';
import { stepText } from '../../src/ai/pex/language.js';

describe('Pex AI RAG unit', () => {
  it('chunks long notes with overlap and redacts secrets and phones', () => {
    const words = Array.from({ length: 450 }, (_, i) => `word${i}`);
    const chunks = chunkText(words.join(' '));
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks[0].split(' ').length).toBeGreaterThanOrEqual(200);
    expect(chunks[0].split(' ').length).toBeLessThanOrEqual(400);
    const redacted = redactForIndex('Call 9876543210 password: hunter2 card 4111111111111111');
    expect(redacted).not.toMatch(/9876543210/);
    expect(redacted).not.toMatch(/hunter2/);
    expect(redacted).not.toMatch(/4111111111111111/);
  });

  it('scores related multilingual notes above unrelated text', () => {
    const query = mockEmbedOne('customer asked for a callback tomorrow');
    const hit = mockEmbedOne('The customer asked for a callback tomorrow about the site visit.');
    const miss = mockEmbedOne('Warehouse inventory count is complete.');
    expect(cosineSimilarity(query, hit)).toBeGreaterThan(cosineSimilarity(query, miss));
    const hiQuery = mockEmbedOne('ग्राहक ने कल कॉलबैक मांगा');
    const hiHit = mockEmbedOne('ग्राहक ने कल कॉलबैक मांगा और कीमत पूछी।');
    expect(cosineSimilarity(hiQuery, hiHit)).toBeGreaterThan(0.4);
  });

  it('accepts the notes search tool and working-step copy', () => {
    expect(validateToolInput('search_notes_semantic', { query: 'callback', limit: 3 }).ok).toBe(
      true
    );
    expect(validateToolInput('search_notes_semantic', { nope: 'x' }).ok).toBe(false);
    expect(stepText('en', 'notes')).toBe('Searching your notes');
  });
});
