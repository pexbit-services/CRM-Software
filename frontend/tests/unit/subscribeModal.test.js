import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const modal = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/components/billing/SubscribeModal.jsx'),
  'utf8'
);

describe('subscribe popup', () => {
  it('asks employees and sales users to contact Super Admin or Manager after they click Subscribe', () => {
    expect(modal).toContain('Connect with your Super Admin or Manager');
    expect(modal).toContain('setContactAdmin(true)');
    expect(modal).toContain('subscribe-modal__contact');
    expect(modal).toContain('isSuperAdmin');
  });
});
