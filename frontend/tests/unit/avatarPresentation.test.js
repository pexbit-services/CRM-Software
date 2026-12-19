import { describe, it, expect } from 'vitest';
import { avatarTintIndex, resolveAvatarPresentation } from '../../src/utils/avatarPresentation';

describe('avatar presentation', () => {
  it('gives stable different tint indexes for different people', () => {
    const a = avatarTintIndex('user-alice');
    const b = avatarTintIndex('user-bob');
    expect(a).toBe(avatarTintIndex('user-alice'));
    expect(b).toBe(avatarTintIndex('user-bob'));
    expect(a).not.toBe(b);
    expect(a).toBeGreaterThanOrEqual(0);
    expect(a).toBeLessThan(8);
  });

  it('uses boy glyph only when gender is MALE', () => {
    expect(resolveAvatarPresentation({ name: 'Sam', gender: 'MALE' }).mode).toBe('boy');
  });

  it('uses girl glyph only when gender is FEMALE', () => {
    expect(resolveAvatarPresentation({ name: 'Sam', gender: 'FEMALE' }).mode).toBe('girl');
  });

  it('falls back to initials when gender is not set', () => {
    const p = resolveAvatarPresentation({ name: 'Test Customer', gender: null });
    expect(p.mode).toBe('initials');
    expect(p.initials).toBe('TC');
  });

  it('treats PREFER_NOT_TO_SAY as initials (not boy/girl)', () => {
    expect(resolveAvatarPresentation({ name: 'Alex', gender: 'PREFER_NOT_TO_SAY' }).mode).toBe(
      'initials'
    );
  });

  it('does not guess gender from a female or male sounding name', () => {
    expect(resolveAvatarPresentation({ name: 'Priya Nair', gender: null }).mode).toBe('initials');
    expect(resolveAvatarPresentation({ name: 'Karan Shah', gender: 'FEMALE' }).mode).toBe('girl');
    expect(resolveAvatarPresentation({ name: 'Asha Mehta', gender: 'MALE' }).mode).toBe('boy');
  });
});
