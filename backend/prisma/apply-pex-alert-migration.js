/**
 * Additive alert, incident, insight, and shadow-score tables. Local databases only.
 * Run: node prisma/apply-pex-alert-migration.js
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

async function addEnumValue(value) {
  await prisma.$executeRawUnsafe(`
    DO $$ BEGIN
      ALTER TYPE "NotificationType" ADD VALUE IF NOT EXISTS '${value}';
    EXCEPTION WHEN duplicate_object THEN NULL;
    END $$;
  `);
}

async function main() {
  assertLocal();
  await addEnumValue('MISSED_CALL');
  await addEnumValue('SYSTEM_INCIDENT');
  await addEnumValue('DAILY_INSIGHT');

  if (!(await tableExists('pex_missed_call_alerts'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_missed_call_alerts" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "phone_key" TEXT NOT NULL,
        "lead_id" TEXT,
        "call_id" TEXT NOT NULL,
        "owner_id" TEXT,
        "miss_count" INTEGER NOT NULL DEFAULT 1,
        "status" TEXT NOT NULL DEFAULT 'OPEN',
        "notification_ids" JSONB NOT NULL DEFAULT '[]',
        "last_missed_at" TIMESTAMPTZ NOT NULL,
        "escalated_at" TIMESTAMPTZ,
        "resolved_at" TIMESTAMPTZ,
        "resolved_by_id" TEXT,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX "pex_missed_call_alerts_company_phone_status_idx" ON "pex_missed_call_alerts" ("company_id", "phone_key", "status")`
    );
  }

  if (!(await tableExists('pex_incidents'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_incidents" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "signal" TEXT NOT NULL,
        "severity" TEXT NOT NULL,
        "status" TEXT NOT NULL DEFAULT 'OPEN',
        "fail_count" INTEGER NOT NULL DEFAULT 0,
        "title" TEXT NOT NULL,
        "message" TEXT NOT NULL,
        "quiet_until" TIMESTAMPTZ,
        "opened_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "resolved_at" TIMESTAMPTZ,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  if (!(await tableExists('pex_daily_insight_sends'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_daily_insight_sends" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "user_id" TEXT NOT NULL,
        "day_key" TEXT NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        UNIQUE ("user_id", "day_key")
      )
    `);
  }

  if (!(await tableExists('pex_user_alert_prefs'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_user_alert_prefs" (
        "user_id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "daily_summary" BOOLEAN NOT NULL DEFAULT true
      )
    `);
  }

  if (!(await tableExists('pex_shadow_models'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_shadow_models" (
        "company_id" TEXT PRIMARY KEY REFERENCES "companies"("id") ON DELETE CASCADE,
        "status" TEXT NOT NULL DEFAULT 'INSUFFICIENT',
        "closed_count" INTEGER NOT NULL DEFAULT 0,
        "converted_count" INTEGER NOT NULL DEFAULT 0,
        "baseline_accuracy" DOUBLE PRECISION,
        "model_accuracy" DOUBLE PRECISION,
        "beats_baseline" BOOLEAN NOT NULL DEFAULT false,
        "opted_in" BOOLEAN NOT NULL DEFAULT false,
        "weights" JSONB,
        "trained_at" TIMESTAMPTZ,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }

  if (!(await tableExists('pex_shadow_scores'))) {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE "pex_shadow_scores" (
        "id" TEXT PRIMARY KEY,
        "company_id" TEXT NOT NULL REFERENCES "companies"("id") ON DELETE CASCADE,
        "lead_id" TEXT NOT NULL UNIQUE,
        "rule_score" INTEGER NOT NULL,
        "shadow_score" INTEGER NOT NULL,
        "why" JSONB NOT NULL,
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (err) => {
    console.error(err.message || err);
    await prisma.$disconnect();
    process.exit(1);
  });
