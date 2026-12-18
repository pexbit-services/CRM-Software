import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn';

/**
 * Top reading progress bar — 3px, transform scaleX only.
 * Restyled to use theme --accent (fills only).
 */
export function ScrollProgress({ className }) {
  const barRef = useRef(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;

    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(doc.scrollHeight - window.innerHeight, 1);
      const y =
        window.__pexbitLenis && typeof window.__pexbitLenis.scroll === 'number'
          ? window.__pexbitLenis.scroll
          : window.scrollY || doc.scrollTop;
      const p = Math.min(1, Math.max(0, y / max));
      bar.style.transform = `scaleX(${reduce ? (p > 0 ? 1 : 0) : p})`;
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });

    const lenis = window.__pexbitLenis;
    const onLenis = () => onScroll();
    if (lenis?.on) lenis.on('scroll', onLenis);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (lenis?.off) lenis.off('scroll', onLenis);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div
      ref={barRef}
      aria-hidden="true"
      className={cn('mkt-scroll-progress', className)}
      style={{
        position: 'fixed',
        insetInline: 0,
        top: 0,
        zIndex: 300,
        height: 3,
        originX: 0,
        transformOrigin: '0 50%',
        transform: 'scaleX(0)',
        background: 'var(--accent, #A100FF)',
        pointerEvents: 'none',
        willChange: 'transform',
      }}
    />
  );
}
