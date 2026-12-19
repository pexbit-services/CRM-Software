/**
 * Additive call-summary tables. Local databases only.
 * Run: node prisma/apply-pex-call-summary-migration.js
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
  if (!(await tableExists('pex_call_summary_settings'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_call_summary_settings" (
        "company_id" TEXT PRIMARY KEY REFERENCES "companies"("id") ON DELETE CASCADE,
        "enabled" BOOLEAN NOT NULL DEFAULT false,
        "minutes_used" INTEGER NOT NULL DEFAULT 0,
        "minutes_reset_at" TIMESTAMPTZ,
        "monthly_minute_cap" INTEGER,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }
  if (!(await tableExists('pex_call_summary_jobs'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_call_summary_jobs" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "call_id" TEXT NOT NULL UNIQUE REFERENCES "call_logs"("id") ON DELETE CASCADE,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "attempts" INTEGER NOT NULL DEFAULT 0,
        "error" TEXT,
        "fixture_key" TEXT,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX "pex_call_summary_jobs_company_status_idx" ON "pex_call_summary_jobs" ("company_id", "status")`
    );
  }
  if (!(await tableExists('pex_call_transcripts'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_call_transcripts" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "call_id" TEXT NOT NULL UNIQUE REFERENCES "call_logs"("id") ON DELETE CASCADE,
        "lead_id" TEXT,
        "employee_id" TEXT,
        "language" TEXT,
        "confidence" DOUBLE PRECISION,
        "text" TEXT NOT NULL,
        "segments" JSONB,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "deleted_at" TIMESTAMPTZ,
        "expires_at" TIMESTAMPTZ
      )
    `);
  }
  if (!(await tableExists('pex_call_summaries'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_call_summaries" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "call_id" TEXT NOT NULL UNIQUE REFERENCES "call_logs"("id") ON DELETE CASCADE,
        "transcript_id" TEXT NOT NULL,
        "lead_id" TEXT,
        "employee_id" TEXT,
        "language" TEXT,
        "short_summary" TEXT NOT NULL,
        "customer_request" TEXT NOT NULL,
        "objections" TEXT NOT NULL,
        "promises" JSONB NOT NULL,
        "mood" TEXT NOT NULL,
        "next_step" TEXT NOT NULL,
        "suggested_follow_ups" JSONB NOT NULL,
        "correction" JSONB,
        "unclear" BOOLEAN NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "deleted_at" TIMESTAMPTZ
      )
    `);
  }
  if (!(await tableExists('pex_call_summary_feedback'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_call_summary_feedback" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "summary_id" TEXT NOT NULL REFERENCES "pex_call_summaries"("id") ON DELETE CASCADE,
        "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "vote" TEXT,
        "comment" TEXT,
        "correction" JSONB,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }
  if (!(await tableExists('pex_transcript_accesses'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_transcript_accesses" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "call_id" TEXT NOT NULL,
        "user_id" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }
  console.log('Call summary tables ready');
}

main()
  .catch((err) => {
    console.error(err.message || err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
