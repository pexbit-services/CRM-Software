import { describe, it, expect } from 'vitest';
import { nextBuildAction } from '../../src/utils/silentAppRefresh.js';

describe('silent app refresh', () => {
  it('remembers the first build without reloading', () => {
    expect(nextBuildAction(null, 'abc1234')).toEqual({ store: 'abc1234', reload: false });
  });

  it('reloads only when the deployed build changes', () => {
    expect(nextBuildAction('abc1234', 'abc1234')).toEqual({ store: 'abc1234', reload: false });
    expect(nextBuildAction('abc1234', 'def5678')).toEqual({ store: 'def5678', reload: true });
  });

  it('ignores a local or missing build id', () => {
    expect(nextBuildAction('abc1234', 'local')).toEqual({ store: 'abc1234', reload: false });
    expect(nextBuildAction(null, '')).toEqual({ store: null, reload: false });
  });
});
