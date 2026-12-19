#!/usr/bin/env node
/**
 * Manual live evaluation. Never used by CI.
 * Requires AI_PROVIDER=anthropic and a server key in the environment.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixture = JSON.parse(fs.readFileSync(path.join(root, 'tests/fixtures/pex-eval.json'), 'utf8'));

if (process.env.AI_PROVIDER === 'mock' || process.env.NODE_ENV === 'test') {
  console.error('ai:eval:live needs the live provider and must not run in CI.');
  process.exit(1);
}
if (!process.env.ANTHROPIC_API_KEY) {
  console.error('ANTHROPIC_API_KEY is required for the live evaluation.');
  process.exit(1);
}

console.log(`Live evaluation set: ${fixture.length} questions.`);
console.log('Run this only with your key, against the local test database.');
console.log('This command does not call the provider by itself until the local API is pointed at that database.');
