import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const css = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../src/index.css'),
  'utf8'
);

function rule(selector) {
  const start = css.indexOf(`${selector} {`);
  expect(start).toBeGreaterThan(-1);
  return css.slice(start, css.indexOf('}', start));
}

describe('work desk menus', () => {
  it('does not clip Create, Recent, Favorites, Today, or Pad panels', () => {
    expect(rule('.app-topbar')).toContain('overflow: visible');
    expect(rule('.app-topbar__center')).toContain('overflow: visible');
    expect(rule('.app-topbar__center')).toContain('min-width: max-content');
    expect(rule('.work-desk')).toContain('overflow: visible');
  });
});
