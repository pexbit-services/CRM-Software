import { useLayoutEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import MarketingBtn from './MarketingBtn';
import { scrollMarketingTo } from './MarketingSmoothScroll';

gsap.registerPlugin(ScrollTrigger);

function scrollToDemo() {
  scrollMarketingTo('#demo', { offset: -24 });
}

/**
 * One-viewport pinned feature story —
 * hand drifts down from above, soft white sides, no hard borders/cuts.
 */
export default function MarketingSpotlight({ items }) {
  const rootRef = useRef(null);
  const pinRef = useRef(null);
  const worldRef = useRef(null);
  const handRef = useRef(null);
  const sidesRef = useRef(null);
  const cardsRef = useRef(null);
  const contentRef = useRef(null);
  const triggerRef = useRef(null);
  const [active, setActive] = useState(0);
  const current = items[active] || items[0];

  useLayoutEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const world = worldRef.current;
    const hand = handRef.current;
    const sides = sidesRef.current;
    const content = contentRef.current;
    const cards = cardsRef.current
      ? [...cardsRef.current.querySelectorAll('.mkt-scrollstory__card')]
      : [];
    if (!root || !pin || !world || !items?.length) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = items.length;

    if (reduce) {
      gsap.set([world, hand, content, sides].filter(Boolean), { clearProps: 'all' });
      cards.forEach((card, i) => gsap.set(card, { opacity: i === 0 ? 1 : 0, y: 0 }));
      return undefined;
    }

    const ctx = gsap.context(() => {
      // Hand parks above the frame, then drops in — no hard cut / border
      if (hand) {
        gsap.set(hand, { yPercent: -72, rotate: -10, scale: 1.12, opacity: 0 });
      }
      gsap.set(world, { opacity: 0.2 });
      if (sides) gsap.set(sides, { opacity: 0.35 });
      if (content) gsap.set(content, { opacity: 0, y: 18 });

      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root,
            start: 'top 90%',
            end: 'top top',
            scrub: 0.65,
          },
        })
        .to(world, { opacity: 1, duration: 1 }, 0)
        .to(hand, { yPercent: -18, rotate: -4, scale: 1.06, opacity: 0.78, duration: 1 }, 0)
        .to(sides, { opacity: 1, duration: 0.7 }, 0.15)
        .to(content, { opacity: 1, y: 0, duration: 0.5 }, 0.28);

      cards.forEach((card, i) => {
        gsap.set(card, {
          opacity: i === 0 ? 1 : 0,
          y: i === 0 ? 0 : 36,
          zIndex: total - i,
          pointerEvents: i === 0 ? 'auto' : 'none',
        });
      });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: () => `+=${Math.max(total, 2) * 100}%`,
          pin: pin,
          scrub: 0.7,
          anticipatePin: 1,
          pinSpacing: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            const idx = Math.min(total - 1, Math.floor(self.progress * total * 0.999));
            setActive((prev) => (prev === idx ? prev : idx));
          },
        },
      });
      triggerRef.current = tl.scrollTrigger;

      // Pinned: hand keeps easing down from above (slow drift, not a spin)
      if (hand) {
        tl.to(hand, { yPercent: 4, rotate: 6, scale: 1.08, duration: 1 }, 0);
      }
      if (sides) {
        tl.to(sides, { opacity: 1, duration: 0.35 }, 0);
      }

      // One card fully visible per scroll step — no stacked double-section look
      const step = 1 / total;
      cards.forEach((card, i) => {
        const start = i * step;
        if (i === 0) {
          tl.to(
            card,
            { opacity: 0, y: -28, duration: step * 0.2, pointerEvents: 'none' },
            start + step * 0.78
          );
          return;
        }
        tl.fromTo(
          card,
          { opacity: 0, y: 36, pointerEvents: 'none' },
          { opacity: 1, y: 0, duration: step * 0.22, pointerEvents: 'auto' },
          start + step * 0.08
        );
        if (i < total - 1) {
          tl.to(
            card,
            { opacity: 0, y: -28, duration: step * 0.2, pointerEvents: 'none' },
            start + step * 0.78
          );
        }
      });
    }, root);

    return () => {
      triggerRef.current = null;
      ctx.revert();
    };
  }, [items]);

  const goToIndex = (i) => {
    setActive(i);
    const st = triggerRef.current;
    if (!st) return;
    const total = items.length || 1;
    const progress = (i + 0.35) / total;
    scrollMarketingTo(st.start + (st.end - st.start) * progress, { immediate: true });
  };

  return (
    <section ref={rootRef} className="mkt-scrollstory" aria-label="Product scroll story">
      <div ref={pinRef} className="mkt-scrollstory__pin">
        <div ref={worldRef} className="mkt-scrollstory__world" aria-hidden="true">
          <div className="mkt-scrollstory__bg">
            <img
              ref={handRef}
              className="mkt-scrollstory__hand"
              src="/marketing/hand-scroll-bg.jpg"
              alt=""
              width={1600}
              height={2000}
              decoding="async"
            />
            <div className="mkt-scrollstory__veil" />
            <div ref={sidesRef} className="mkt-scrollstory__sides">
              <span className="mkt-scrollstory__side mkt-scrollstory__side--l" />
              <span className="mkt-scrollstory__side mkt-scrollstory__side--r" />
            </div>
          </div>
        </div>

        <div ref={contentRef} className="mkt-scrollstory__foreground">
          <div className="mkt-scrollstory__content">
            <div className="mkt-scrollstory__copy">
              <p className="mkt-scrollstory__kicker">{current.kicker}</p>
              <h2 className="mkt-scrollstory__title">{current.title}</h2>
              <p className="mkt-scrollstory__text">{current.text}</p>
              <MarketingBtn
                href="#demo"
                className="mkt-btn mkt-btn--gold mkt-btn--pill mkt-btn--sm"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToDemo();
                }}
              >
                Discover more →
              </MarketingBtn>
            </div>

            <div className="mkt-scrollstory__stage">
              <div ref={cardsRef} className="mkt-scrollstory__stack">
                {items.map((item, i) => (
                  <article key={item.title} className="mkt-scrollstory__card" data-index={i}>
                    <img
                      className="mkt-scrollstory__shot"
                      src={item.image}
                      alt=""
                      width={1152}
                      height={864}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                  </article>
                ))}
              </div>
            </div>
          </div>

          <div className="mkt-scrollstory__rail" role="tablist" aria-label="Features">
            {items.map((item, i) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={active === i}
                className={`mkt-scrollstory__dot ${active === i ? 'is-active' : ''}`}
                onClick={() => goToIndex(i)}
              >
                <span className="mkt-scrollstory__dot-label">{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
