import { describe, it, expect } from 'vitest';
import { PEXBIT_RING, playNotificationSound } from '../../src/utils/notificationSound.js';

describe('notification ring', () => {
  it('uses a louder three-strike Pexbit ring', () => {
    expect(PEXBIT_RING.peak).toBeGreaterThan(0.35);
    expect(PEXBIT_RING.strikes.map((strike) => strike.freq)).toEqual([784, 988, 1318.5]);
  });

  it('does not throw when the browser blocks audio', () => {
    expect(() => playNotificationSound()).not.toThrow();
  });
});
