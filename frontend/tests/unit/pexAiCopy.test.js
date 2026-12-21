import { describe, it, expect } from 'vitest';
import { detectPexLanguage, pexDisclaimer } from '../../src/utils/pexAiCopy.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src');

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, files);
    else if (/\.(js|jsx)$/.test(entry.name)) files.push(full);
  }
  return files;
}

describe('Pex AI copy', () => {
  it('localizes the disclaimer', () => {
    expect(pexDisclaimer('en')).toBe(
      'Pex AI can make mistakes. Please re-check important information.'
    );
    expect(pexDisclaimer('hi')).toBe('Pex AI से गलती हो सकती है। ज़रूरी जानकारी दोबारा जाँच लें।');
    expect(pexDisclaimer('hinglish')).toBe(
      'Pex AI se galti ho sakti hai. Zaroori jaankari dobara check kar lein.'
    );
    expect(detectPexLanguage('Show overdue follow-ups')).toBe('en');
  });

  it('keeps provider model names out of the frontend source', () => {
    const hits = walk(srcRoot).filter((file) =>
      /claude-|anthropic|claude-haiku|claude-sonnet|claude-opus/i.test(
        fs.readFileSync(file, 'utf8')
      )
    );
    expect(hits).toEqual([]);
  });

  it('keeps the chat picker in one closed menu and uses a voice icon', () => {
    const sheet = fs.readFileSync(
      path.join(srcRoot, 'components/pexai/PexAiAgentSheet.jsx'),
      'utf8'
    );
    expect(sheet).toContain('aria-label="Voice input"');
    expect(sheet).toContain('role="menu"');
    expect(sheet).toContain('More models');
    expect(sheet).not.toMatch(/>\s*Mic\s*</);
  });

  it('keeps the dashboard Pex AI card as a small movable widget', () => {
    const card = fs.readFileSync(
      path.join(srcRoot, 'components/pexai/PexAiDashboardCard.jsx'),
      'utf8'
    );
    expect(card).toContain('pex-ai-widget');
    expect(card).toContain('Move Pex AI');
    expect(card).not.toContain('Today&apos;s top 3 priorities');
  });
});
