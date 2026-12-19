import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { FEATURE_CATEGORIES, MARKETING_FEATURES } from '../../constants/marketingContent';

gsap.registerPlugin(ScrollTrigger);

/**
 * Features page GSAP stage — left 3D stacked cards scrub while pinned,
 * right floating stage moves with scroll (gsap.com/scroll energy).
 */
export default function FeaturesScrollStage() {
  const rootRef = useRef(null);
  const pinRef = useRef(null);
  const trackRef = useRef(null);
  const stageRef = useRef(null);
  const shapesRef = useRef(null);
  const [activeSlug, setActiveSlug] = useState(MARKETING_FEATURES[0]?.slug);

  const groups = useMemo(
    () =>
      FEATURE_CATEGORIES.map((cat) => ({
        cat,
        items: MARKETING_FEATURES.filter((f) => f.category === cat),
      })).filter((g) => g.items.length),
    []
  );

  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const active = flat.find((f) => f.slug === activeSlug) || flat[0];

  useLayoutEffect(() => {
    const root = rootRef.current;
    const pin = pinRef.current;
    const track = trackRef.current;
    const stage = stageRef.current;
    const shapes = shapesRef.current
      ? [...shapesRef.current.querySelectorAll('.mkt-featscroll__shape')]
      : [];
    const wraps = root ? [...root.querySelectorAll('.mkt-featscroll__card-wrap')] : [];
    if (!root || !pin || !track || !stage || !wraps.length) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return undefined;

    const ctx = gsap.context(() => {
      const desktop = window.matchMedia('(min-width: 960px)').matches;
      // Short pin — ~45% viewport per feature, capped so page doesn't feel endless
      const pinDistance = Math.min(Math.max(wraps.length * 45, 180), 420);

      wraps.forEach((wrap) => {
        gsap.set(wrap, { transformPerspective: 900, transformStyle: 'preserve-3d' });
      });

      if (desktop) {
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: root,
            start: 'top top',
            end: () => `+=${pinDistance}%`,
            pin: pin,
            scrub: 0.35,
            anticipatePin: 1,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              const idx = Math.min(
                wraps.length - 1,
                Math.floor(self.progress * wraps.length * 0.999)
              );
              const slug = wraps[idx]?.dataset?.slug;
              if (slug) setActiveSlug((prev) => (prev === slug ? prev : slug));
            },
          },
        });

        const list = root.querySelector('.mkt-featscroll__list');
        const overflow = Math.max(
          0,
          track.scrollHeight - (list?.clientHeight || window.innerHeight * 0.85)
        );
        tl.to(track, { y: -overflow, duration: 1 }, 0);

        shapes.forEach((shape, i) => {
          const dir = i % 2 === 0 ? 1 : -1;
          tl.to(
            shape,
            {
              y: dir * (36 + i * 16),
              x: dir * (18 + i * 10),
              duration: 1,
            },
            0
          );
        });

        wraps.forEach((wrap, i) => {
          const start = i / wraps.length;
          const localDecks = [...wrap.querySelectorAll('.mkt-featscroll__deck')];

          localDecks.forEach((deck, d) => {
            tl.to(
              deck,
              {
                x: 8 + d * 8,
                y: 6 + d * 6,
                opacity: 0.55 - d * 0.1,
                duration: 1 / wraps.length,
              },
              start
            );
          });
        });
      } else {
        // Mobile: no pin — scrub shapes against section scroll + card observers
        gsap.to(shapes, {
          y: (i) => (i % 2 === 0 ? 60 : -50),
          x: (i) => (i % 2 === 0 ? 28 : -24),
          rotate: (i) => (i % 2 === 0 ? 18 : -22),
          ease: 'none',
          scrollTrigger: {
            trigger: root,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.7,
          },
        });

        wraps.forEach((wrap) => {
          ScrollTrigger.create({
            trigger: wrap,
            start: 'top 65%',
            end: 'bottom 35%',
            onEnter: () => setActiveSlug(wrap.dataset.slug),
            onEnterBack: () => setActiveSlug(wrap.dataset.slug),
          });
        });
      }
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={rootRef} className="mkt-featscroll" aria-label="CRM features">
      <div ref={pinRef} className="mkt-featscroll__pin">
        <div className="mkt-featscroll__layout">
          <div className="mkt-featscroll__list">
            <div ref={trackRef} className="mkt-featscroll__track">
              {groups.map((group) => (
                <div key={group.cat} className="mkt-featscroll__group">
                  <p className="mkt-featscroll__cat">{group.cat}</p>
                  {group.items.map((f) => (
                    <div
                      key={f.slug}
                      id={f.slug}
                      data-slug={f.slug}
                      className={`mkt-featscroll__card-wrap ${activeSlug === f.slug ? 'is-active' : ''}`}
                    >
                      <span
                        className="mkt-featscroll__deck mkt-featscroll__deck--1"
                        aria-hidden="true"
                      />
                      <span
                        className="mkt-featscroll__deck mkt-featscroll__deck--2"
                        aria-hidden="true"
                      />
                      <span
                        className="mkt-featscroll__deck mkt-featscroll__deck--3"
                        aria-hidden="true"
                      />
                      <article className="mkt-featscroll__card">
                        <h3>{f.title}</h3>
                        <p className="mkt-featscroll__lead">{f.desc}</p>
                        <p className="mkt-featscroll__body">{f.detail}</p>
                      </article>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <aside className="mkt-featscroll__aside" aria-hidden="true">
            <div ref={stageRef} className="mkt-featscroll__stage">
              <div ref={shapesRef} className="mkt-featscroll__shapes">
                <span className="mkt-featscroll__shape mkt-featscroll__shape--a" />
                <span className="mkt-featscroll__shape mkt-featscroll__shape--b" />
                <span className="mkt-featscroll__shape mkt-featscroll__shape--c" />
                <span className="mkt-featscroll__shape mkt-featscroll__shape--d" />
                <span className="mkt-featscroll__shape mkt-featscroll__shape--e" />
              </div>

              <div className="mkt-featscroll__panel">
                <p className="mkt-featscroll__panel-kicker">{active?.category}</p>
                <p className="mkt-featscroll__panel-title">{active?.title}</p>
                <p className="mkt-featscroll__panel-text">{active?.desc}</p>
                <div className="mkt-featscroll__panel-stack">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
