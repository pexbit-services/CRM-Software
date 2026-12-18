import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/** Shared Lenis instance for marketing pages (GSAP ScrollTrigger synced). */
export let marketingLenis = null;

export function scrollMarketingTo(target, options = {}) {
  const lenis = marketingLenis;
  if (lenis) {
    lenis.scrollTo(target, options);
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: options.immediate ? 'auto' : 'smooth' });
    return;
  }
  if (typeof target === 'string') {
    document.querySelector(target)?.scrollIntoView({
      behavior: options.immediate ? 'auto' : 'smooth',
      block: 'start',
    });
  }
}

/**
 * Lenis smooth scroll — same feel as lenis.dev, wired for the whole marketing site.
 */
export default function MarketingSmoothScroll({ paused = false }) {
  const { pathname } = useLocation();

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    const lenis = new Lenis({
      // Butter-smooth (Lenis.dev feel) without sticky lag
      lerp: 0.075,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.05,
      smoothWheel: true,
      syncTouch: false,
      anchors: { offset: 72 },
      autoRaf: false,
      stopInertiaOnNavigate: true,
      allowNestedScroll: true,
      respectReducedMotion: true,
    });

    marketingLenis = lenis;
    window.__pexbitLenis = lenis;

    lenis.on('scroll', ScrollTrigger.update);
    const onTick = (time) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);
    document.documentElement.classList.add('lenis', 'lenis-smooth');

    ScrollTrigger.refresh();

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      marketingLenis = null;
      delete window.__pexbitLenis;
      document.documentElement.classList.remove('lenis', 'lenis-smooth');
      ScrollTrigger.refresh();
    };
  }, []);

  useEffect(() => {
    const lenis = marketingLenis;
    if (lenis) {
      lenis.reset();
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    const id = window.requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => window.cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    const lenis = marketingLenis;
    if (!lenis) return undefined;
    if (paused) lenis.stop();
    else lenis.start();
    return undefined;
  }, [paused]);

  return null;
}
