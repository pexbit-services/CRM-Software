/**
 * Additive Pex AI embeddings table. Local databases only.
 * Run: node prisma/apply-pex-rag-migration.js
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function assertLocal() {
  const url = process.env.DATABASE_URL || '';
  if (!/localhost|127\.0\.0\.1/.test(url)) {
    throw new Error('Refusing to migrate: DATABASE_URL is not local.');
  }
}

async function tableExists(table) {
  const rows = await prisma.$queryRaw`
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = ${table}
    LIMIT 1
  `;
  return rows.length > 0;
}

async function main() {
  assertLocal();
  try {
    await prisma.$executeRawUnsafe(`CREATE EXTENSION IF NOT EXISTS vector`);
    console.log('pgvector extension ready');
  } catch (err) {
    console.log('pgvector extension unavailable:', err.message);
  }

  if (!(await tableExists('pex_embeddings'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_embeddings" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "source_type" TEXT NOT NULL,
        "source_id" TEXT NOT NULL,
        "chunk_index" INTEGER NOT NULL,
        "text" TEXT NOT NULL,
        "text_hash" TEXT NOT NULL,
        "embedding" DOUBLE PRECISION[] NOT NULL,
        "language" TEXT,
        "lead_id" TEXT,
        "assigned_to_id" TEXT,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "deleted_at" TIMESTAMPTZ
      )
    `);
    await prisma.$executeRawUnsafe(
      `CREATE UNIQUE INDEX "pex_embeddings_source_chunk_key" ON "pex_embeddings" ("company_id", "source_type", "source_id", "chunk_index")`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX "pex_embeddings_company_deleted_idx" ON "pex_embeddings" ("company_id", "deleted_at")`
    );
    console.log('Created pex_embeddings');
  }

  const vectorReady = await prisma.$queryRaw`
    SELECT 1 FROM pg_extension WHERE extname = 'vector' LIMIT 1
  `;
  if (vectorReady.length) {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "pex_embeddings" ADD COLUMN IF NOT EXISTS "embedding_vec" vector(384)`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "pex_embeddings_vec_idx" ON "pex_embeddings" USING ivfflat ("embedding_vec" vector_cosine_ops)`
    );
    console.log('pgvector column and index ready');
  }
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
