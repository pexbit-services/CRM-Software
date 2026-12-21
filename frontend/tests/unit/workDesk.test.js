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
    const deskStart = css.indexOf('.work-desk {\n  width: 100%;');
    expect(deskStart).toBeGreaterThan(-1);
    expect(css.slice(deskStart, css.indexOf('}', deskStart))).toContain('overflow: visible');
  });

  it('hides Create, Recent, Favorites, Today, and Pad on phones and tablets', () => {
    const hideAt = css.indexOf('@media (max-width: 1100px), (hover: none) and (pointer: coarse)');
    expect(hideAt).toBeGreaterThan(-1);
    const block = css.slice(hideAt, css.indexOf('@media (max-width: 900px)', hideAt));
    expect(block).toContain('.app-topbar__center');
    expect(block).toContain('.work-desk');
    expect(block).toContain('display: none !important');
  });
});
