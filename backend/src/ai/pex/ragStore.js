import prisma from '../../config/db.js';
import { projectSignature } from './ragEmbed.js';

let tableReady = null;

export function ragLocalWritesAllowed() {
  const url = process.env.DATABASE_URL || '';
  return /localhost|127\.0\.0\.1/.test(url);
}

export async function ragTableReady() {
  if (tableReady === true) return true;
  try {
    const rows = await prisma.$queryRaw`
      SELECT 1 FROM information_schema.tables
      WHERE table_schema = 'public' AND table_name = 'pex_embeddings'
      LIMIT 1
    `;
    tableReady = rows.length > 0;
    return tableReady;
  } catch {
    tableReady = false;
    return false;
  }
}

export function resetRagTableCache() {
  tableReady = null;
  cubeReady = null;
}

function vectorLiteral(vec) {
  return `{${(vec || []).map((n) => Number(n) || 0).join(',')}}`;
}

function cubeLiteral(vec) {
  return `(${projectSignature(vec)
    .map((n) => Number(n) || 0)
    .join(',')})`;
}

let cubeReady = null;

export async function ensureCubeIndex() {
  if (!ragLocalWritesAllowed() || !(await ragTableReady())) return false;
  if (cubeReady === true) return true;
  try {
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS cube`);
    await prisma.$executeRawUnsafe(`ALTER TABLE pex_embeddings ADD COLUMN IF NOT EXISTS sig cube`);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS pex_embeddings_sig_idx ON pex_embeddings USING gist (sig)`
    );
    cubeReady = true;
    return true;
  } catch {
    cubeReady = false;
    return false;
  }
}

export async function refreshSourceSig({ companyId, sourceType, sourceId, embedding }) {
  if (!(await ensureCubeIndex()) || !embedding?.length) return;
  await prisma.$executeRawUnsafe(
    `UPDATE pex_embeddings SET sig = $1::cube WHERE company_id = $2 AND source_type = $3 AND source_id = $4`,
    cubeLiteral(embedding),
    companyId,
    sourceType,
    sourceId
  );
}

export async function refreshCompanySigs(companyId, embedding = null) {
  if (!(await ensureCubeIndex())) return;
  if (embedding?.length) {
    await prisma.$executeRawUnsafe(
      `UPDATE pex_embeddings SET sig = $1::cube WHERE company_id = $2`,
      cubeLiteral(embedding),
      companyId
    );
    await prisma.$executeRawUnsafe(`ANALYZE pex_embeddings`);
    return;
  }
  const rows = await prisma.pexEmbedding.findMany({
    where: { companyId },
    select: { id: true, embedding: true },
  });
  for (const row of rows) {
    await prisma.$executeRawUnsafe(
      `UPDATE pex_embeddings SET sig = $1::cube WHERE id = $2`,
      cubeLiteral(row.embedding),
      row.id
    );
  }
}

export async function replaceSourceChunks({
  companyId,
  sourceType,
  sourceId,
  leadId = null,
  assignedToId = null,
  language = null,
  chunks,
}) {
  if (!ragLocalWritesAllowed() || !(await ragTableReady())) return { indexed: 0 };
  await prisma.pexEmbedding.deleteMany({
    where: { companyId, sourceType, sourceId },
  });
  if (!chunks?.length) return { indexed: 0 };
  await prisma.pexEmbedding.createMany({
    data: chunks.map((chunk, index) => ({
      companyId,
      sourceType,
      sourceId,
      chunkIndex: index,
      text: chunk.text,
      textHash: chunk.textHash,
      embedding: chunk.embedding,
      language: chunk.language || language,
      leadId,
      assignedToId,
    })),
  });
  if (chunks[0]?.embedding?.length) {
    await refreshSourceSig({
      companyId,
      sourceType,
      sourceId,
      embedding: chunks[0].embedding,
    });
  }
  return { indexed: chunks.length };
}

export async function markSourceDeleted({ companyId, sourceType, sourceIds }) {
  if (!ragLocalWritesAllowed() || !(await ragTableReady()) || !sourceIds?.length) return 0;
  const result = await prisma.pexEmbedding.updateMany({
    where: { companyId, sourceType, sourceId: { in: sourceIds }, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  return result.count;
}

export async function markLeadNotesDeleted({ companyId, leadIds }) {
  if (!ragLocalWritesAllowed() || !(await ragTableReady()) || !leadIds?.length) return 0;
  const result = await prisma.pexEmbedding.updateMany({
    where: { companyId, sourceType: 'note', leadId: { in: leadIds }, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  return result.count;
}

export async function restoreLeadNotes({ companyId, leadIds }) {
  if (!ragLocalWritesAllowed() || !(await ragTableReady()) || !leadIds?.length) return 0;
  const result = await prisma.pexEmbedding.updateMany({
    where: { companyId, sourceType: 'note', leadId: { in: leadIds }, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  return result.count;
}

export async function deleteSourceChunks({ companyId, sourceType, sourceIds }) {
  if (!ragLocalWritesAllowed() || !(await ragTableReady()) || !sourceIds?.length) return 0;
  const result = await prisma.pexEmbedding.deleteMany({
    where: { companyId, sourceType, sourceId: { in: sourceIds } },
  });
  return result.count;
}

export async function searchChunks({
  companyId,
  queryVec,
  userIds = null,
  leadId = null,
  sourceType = null,
  limit = 5,
}) {
  if (!(await ragTableReady()) || !companyId || !queryVec?.length) return [];
  const take = Math.min(12, Math.max(1, Number(limit) || 5));
  const useCube = await ensureCubeIndex();
  const params = [];
  const add = (value) => {
    params.push(value);
    return `$${params.length}`;
  };
  const filters = [`e.company_id = ${add(companyId)}`, `e.deleted_at IS NULL`];
  if (useCube) filters.push(`e.sig IS NOT NULL`);
  if (leadId) filters.push(`e.lead_id = ${add(leadId)}`);
  if (sourceType) filters.push(`e.source_type = ${add(sourceType)}`);
  if (userIds) {
    filters.push(`(
      e.source_type IN ('help_doc', 'template')
      OR e.assigned_to_id = ANY(${add(userIds)}::text[])
    )`);
  }
  filters.push(`(
        e.source_type <> 'note'
        OR EXISTS (
          SELECT 1 FROM notes n
          JOIN leads l ON l.id = n.lead_id
          WHERE n.id = e.source_id
            AND n.deleted_at IS NULL
            AND l.deleted_at IS NULL
            AND l.company_id = e.company_id
        )
      )`);
  const where = filters.join(' AND ');
  let idSql = `SELECT e.id FROM pex_embeddings e WHERE ${where}`;
  if (useCube) {
    idSql += ` ORDER BY e.sig <-> ${add(cubeLiteral(queryVec))}::cube LIMIT ${add(Math.max(take * 8, 40))}`;
  } else {
    idSql += ` LIMIT ${add(Math.max(take * 8, 40))}`;
  }
  const idRows = await prisma.$queryRawUnsafe(idSql, ...params);
  const ids = (idRows || []).map((row) => row.id).filter(Boolean);
  if (!ids.length) return [];
  const scoreParams = [vectorLiteral(queryVec), ids];
  const rows = await prisma.$queryRawUnsafe(
    `
    SELECT e.id, e.source_type, e.source_id, e.text, e.lead_id, e.language,
           l.customer_name,
           (
             SELECT COALESCE(SUM(x.a * x.b), 0)
               / NULLIF(SQRT(SUM(x.a * x.a)) * SQRT(SUM(x.b * x.b)), 0)
             FROM unnest(e.embedding, $1::float8[]) AS x(a, b)
           ) AS score
    FROM pex_embeddings e
    LEFT JOIN leads l ON l.id = e.lead_id
    WHERE e.id = ANY($2::text[])
    ORDER BY score DESC NULLS LAST
    LIMIT ${take}
    `,
    ...scoreParams
  );
  return rows || [];
}

export async function countCompanyChunks(companyId) {
  if (!(await ragTableReady())) return 0;
  return prisma.pexEmbedding.count({ where: { companyId, deletedAt: null } });
}
