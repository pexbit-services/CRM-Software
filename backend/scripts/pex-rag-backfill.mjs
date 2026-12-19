/**
 * Local-only Pex AI note index backfill.
 *   node scripts/pex-rag-backfill.mjs --dry-run
 *   node scripts/pex-rag-backfill.mjs
 */
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const backend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const useTest = process.env.LOAD_ENV_TEST === '1' || process.env.NODE_ENV === 'test';
dotenv.config({
  path: path.join(backend, useTest ? '.env.test' : '.env'),
  override: true,
});

const dryRun = process.argv.includes('--dry-run');
const { runLocalRagBackfill } = await import('../src/ai/pex/ragWorker.js');
const result = await runLocalRagBackfill({ dryRun });
console.log(JSON.stringify(result));
process.exit(0);
