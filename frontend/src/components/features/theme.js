/**
 * Pexbit marketing theme tokens — white SaaS + brand purple accent.
 * Mirror into CSS as --accent, --accent-soft, --on-accent, --bg, --ink, --muted, --panel, --panel-border.
 * Accent is for fills only (never as body text on white).
 */
export const ACCENT = '#A100FF';
export const ACCENT_SOFT = '#F3E8FF';
export const ON_ACCENT = '#FFFFFF';
export const BG = '#FFFFFF';
export const INK = '#111111';
export const MUTED = '#5C5C5C';
export const PANEL = '#F7F7F5';
export const PANEL_BORDER = '#E8E8E4';

export const theme = {
  accent: ACCENT,
  accentSoft: ACCENT_SOFT,
  onAccent: ON_ACCENT,
  bg: BG,
  ink: INK,
  muted: MUTED,
  panel: PANEL,
  panelBorder: PANEL_BORDER,
};

/** Apply CSS custom properties on :root (or a scoped element). */
export function applyThemeVars(
  el = typeof document !== 'undefined' ? document.documentElement : null
) {
  if (!el) return;
  el.style.setProperty('--accent', ACCENT);
  el.style.setProperty('--accent-soft', ACCENT_SOFT);
  el.style.setProperty('--on-accent', ON_ACCENT);
  el.style.setProperty('--bg', BG);
  el.style.setProperty('--ink', INK);
  el.style.setProperty('--muted', MUTED);
  el.style.setProperty('--panel', PANEL);
  el.style.setProperty('--panel-border', PANEL_BORDER);
}

export default theme;
