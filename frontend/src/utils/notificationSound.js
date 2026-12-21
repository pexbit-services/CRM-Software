let audioCtx = null;
let lastRingAt = 0;

/** Unique Pexbit desk ring: rising bell strikes, louder than a plain beep. */
export const PEXBIT_RING = {
  peak: 0.46,
  minGapMs: 700,
  strikes: [
    { at: 0, freq: 784, decay: 0.28, gain: 0.72 },
    { at: 0.16, freq: 988, decay: 0.32, gain: 0.86 },
    { at: 0.34, freq: 1318.5, decay: 0.62, gain: 1 },
  ],
};

function getCtx() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioCtx) audioCtx = new AudioCtx();
  return audioCtx;
}

async function unlockAudioContext() {
  try {
    const ctx = getCtx();
    if (ctx?.state === 'suspended') await ctx.resume();
  } catch {
    // ignore if browser blocks autoplay
  }
}

if (typeof window !== 'undefined') {
  const unlock = () => {
    void unlockAudioContext();
  };
  window.addEventListener('pointerdown', unlock);
  window.addEventListener('keydown', unlock);
}

function strikeBell(ctx, dest, start, freq, decay, gainValue) {
  const partials = [
    { ratio: 1, level: 1 },
    { ratio: 2.01, level: 0.34 },
    { ratio: 2.76, level: 0.16 },
    { ratio: 4.07, level: 0.07 },
  ];

  partials.forEach((partial) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * partial.ratio, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0002, gainValue * partial.level),
      start + 0.012
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + decay + 0.02);
  });
}

/** Pexbit CRM ring — plays as soon as a new alert arrives. */
export function playNotificationSound() {
  try {
    const nowMs = Date.now();
    if (nowMs - lastRingAt < PEXBIT_RING.minGapMs) return;
    lastRingAt = nowMs;

    void unlockAudioContext();
    const ctx = getCtx();
    if (!ctx) return;
    const start = ctx.currentTime + 0.01;
    const master = ctx.createGain();
    master.gain.setValueAtTime(PEXBIT_RING.peak, start);
    master.connect(ctx.destination);

    PEXBIT_RING.strikes.forEach((strike) => {
      strikeBell(ctx, master, start + strike.at, strike.freq, strike.decay, strike.gain);
    });
  } catch {
    // ignore if audio blocked
  }
}

export function showDesktopNotification({ title, body, tag, onClick }) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return null;

  const n = new Notification(title, {
    body,
    tag: tag || title,
    icon: '/favicon.png',
    requireInteraction: false,
  });

  n.onclick = () => {
    window.focus();
    n.close();
    onClick?.();
  };

  setTimeout(() => n.close(), 8000);
  return n;
}
