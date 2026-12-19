import prisma from '../../config/db.js';
import { chunkText, hashText, languageOf, redactForIndex } from './ragText.js';
import { embedPassages } from './ragEmbed.js';
import {
  deleteSourceChunks,
  markLeadNotesDeleted,
  ragLocalWritesAllowed,
  ragTableReady,
  replaceSourceChunks,
  restoreLeadNotes,
} from './ragStore.js';

const HELP_DOCS = [
  {
    id: 'help-notes',
    text: 'Customer notes stay on the customer record. Pex AI can search notes you are allowed to see.',
  },
  {
    id: 'help-followups',
    text: 'Follow-ups show who to call today. Overdue follow-ups stay visible until they are completed.',
  },
  {
    id: 'help-bin',
    text: 'Deleted customers go to Bin first. Restoring a customer also restores that customer notes.',
  },
];

const queue = [];
let draining = false;

export function queueNoteIndex(noteId) {
  if (!noteId) return;
  queue.push({ type: 'note', id: noteId });
  drainQueue().catch(() => {});
}

export function queueLeadNotes(companyId, leadIds, action) {
  if (!companyId || !leadIds?.length) return Promise.resolve();
  queue.push({ type: 'lead-notes', companyId, leadIds, action });
  return drainQueue();
}

async function drainQueue() {
  if (draining) return;
  draining = true;
  try {
    while (queue.length) {
      const job = queue.shift();
      if (job.type === 'note') await indexNote(job.id);
      if (job.type === 'lead-notes' && job.action === 'delete') {
        await markLeadNotesDeleted({ companyId: job.companyId, leadIds: job.leadIds });
      }
      if (job.type === 'lead-notes' && job.action === 'restore') {
        await restoreLeadNotes({ companyId: job.companyId, leadIds: job.leadIds });
        for (const leadId of job.leadIds) await indexLeadNotes(job.companyId, leadId);
      }
      if (job.type === 'lead-notes' && job.action === 'purge') {
        await deleteSourceChunks({
          companyId: job.companyId,
          sourceType: 'note',
          sourceIds: job.noteIds || [],
        });
      }
    }
  } finally {
    draining = false;
  }
}

async function buildChunks(text) {
  const pieces = chunkText(text);
  const embeddings = await embedPassages(pieces);
  return pieces.map((piece, index) => ({
    text: piece,
    textHash: hashText(piece),
    embedding: embeddings[index] || [],
    language: languageOf(piece),
  }));
}

export async function indexNote(noteId) {
  if (!(await ragTableReady()) || !noteId) return { indexed: 0 };
  const note = await prisma.note.findFirst({
    where: { id: noteId },
    include: {
      lead: { select: { id: true, companyId: true, assignedToId: true, deletedAt: true } },
    },
  });
  if (!note?.lead?.companyId) return { indexed: 0 };
  if (note.deletedAt || note.lead.deletedAt) {
    await markLeadNotesDeleted({ companyId: note.lead.companyId, leadIds: [note.lead.id] });
    return { indexed: 0, deleted: true };
  }
  const chunks = await buildChunks(note.content);
  return replaceSourceChunks({
    companyId: note.lead.companyId,
    sourceType: 'note',
    sourceId: note.id,
    leadId: note.lead.id,
    assignedToId: note.lead.assignedToId,
    language: languageOf(note.content),
    chunks,
  });
}

export async function indexLeadNotes(companyId, leadId) {
  const notes = await prisma.note.findMany({
    where: { leadId, deletedAt: null, lead: { companyId, deletedAt: null } },
    select: { id: true },
  });
  let indexed = 0;
  for (const note of notes) {
    const result = await indexNote(note.id);
    indexed += result.indexed || 0;
  }
  return indexed;
}

export async function indexHelpDocs(companyId) {
  if (!(await ragTableReady()) || !companyId) return 0;
  let indexed = 0;
  for (const doc of HELP_DOCS) {
    const chunks = await buildChunks(doc.text);
    const result = await replaceSourceChunks({
      companyId,
      sourceType: 'help_doc',
      sourceId: doc.id,
      chunks,
    });
    indexed += result.indexed || 0;
  }
  return indexed;
}

export async function indexCompanySources(companyId, { dryRun = false } = {}) {
  if (!companyId) return { notes: 0, chunks: 0, dryRun };
  if (!dryRun && !ragLocalWritesAllowed()) return { notes: 0, chunks: 0, dryRun: false };
  const notes = await prisma.note.findMany({
    where: { deletedAt: null, lead: { companyId, deletedAt: null } },
    select: { id: true, content: true },
  });
  if (dryRun) {
    const chunks = notes.reduce((sum, note) => sum + chunkText(note.content).length, 0);
    return { notes: notes.length, chunks, dryRun: true };
  }
  if (!(await ragTableReady())) return { notes: notes.length, chunks: 0, dryRun: false };
  let chunks = 0;
  for (const note of notes) {
    const existing = await prisma.pexEmbedding.findFirst({
      where: {
        companyId,
        sourceType: 'note',
        sourceId: note.id,
        chunkIndex: 0,
        deletedAt: null,
      },
      select: { textHash: true },
    });
    const nextHash = hashText(redactForIndex(chunkText(note.content)[0] || ''));
    if (existing?.textHash === nextHash && chunkText(note.content).length === 1) continue;
    const result = await indexNote(note.id);
    chunks += result.indexed || 0;
  }
  chunks += await indexHelpDocs(companyId);
  return { notes: notes.length, chunks, dryRun: false };
}

export async function syncDeletedNote(companyId, noteId) {
  return deleteSourceChunks({ companyId, sourceType: 'note', sourceIds: [noteId] });
}

export { HELP_DOCS };
