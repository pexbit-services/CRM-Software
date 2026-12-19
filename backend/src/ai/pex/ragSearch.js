import { embedPassages } from './ragEmbed.js';
import { countCompanyChunks, ragLocalWritesAllowed, searchChunks } from './ragStore.js';
import { indexCompanySources } from './ragIndex.js';
import { redactForIndex, sharesContentToken } from './ragText.js';

const MIN_SCORE = 0.18;

export const NOTES_EMPTY = {
  en: 'I could not find this in your notes',
  hi: 'मुझे यह आपके नोट्स में नहीं मिला',
  hinglish: 'Mujhe ye aapke notes mein nahi mila',
};

export async function searchNotesSemantic(ctx, input = {}) {
  const query = redactForIndex(input.query || '');
  const limit = Math.min(8, Math.max(1, Number(input.limit) || 5));
  if (!query) {
    return { count: 0, matches: [], empty: NOTES_EMPTY.en, untrusted: true };
  }
  if (ragLocalWritesAllowed() && (await countCompanyChunks(ctx.scope.companyId)) === 0) {
    await indexCompanySources(ctx.scope.companyId);
  }
  const [queryVec] = await embedPassages([query]);
  const rows = await searchChunks({
    companyId: ctx.scope.companyId,
    queryVec,
    userIds: ctx.scope.userIds,
    leadId: input.customer_id || null,
    sourceType: input.source_type || null,
    limit: Math.max(limit, 8),
  });
  const matches = rows
    .filter((row) => Number(row.score) >= MIN_SCORE && sharesContentToken(query, row.text))
    .slice(0, limit)
    .map((row) => ({
      customer: row.customer_name || null,
      customerRef: row.lead_id || null,
      noteRef: row.source_type === 'note' ? row.source_id : null,
      sourceType: row.source_type,
      excerpt: String(row.text || '').slice(0, 280),
      score: Number(row.score) || 0,
      citation: row.customer_name
        ? `${row.customer_name} note`
        : row.source_type === 'help_doc'
          ? 'Help'
          : 'Note',
    }));
  return {
    count: matches.length,
    matches,
    empty: matches.length ? null : NOTES_EMPTY.en,
    untrusted: true,
  };
}
