import { useLayoutEffect, useMemo, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const STATEMENT =
  'Move at the speed of your sales floor without losing the thread. Pexbit lives inside the day — leads, calls, follow-ups, and reports — so every change ships with the right owner and the next move already drafted.';

const SIDE_POINTS = [
  'One desk for the floor',
  'Calls on the lead timeline',
  'Follow-ups that actually fire',
  'Managers see live pulse',
];

/**
 * Pinned statement — scroll stays locked here until every word reveals.
 */
export default function MarketingStatement() {
  const sectionRef = useRef(null);
  const textRef = useRef(null);
  const sideRef = useRef(null);

  const words = useMemo(
    () =>
      STATEMENT.split(/(\s+)/).map((part, i) =>
        part.trim() === '' ? (
          part
        ) : (
          <span key={`${part}-${i}`} className="mkt-statement-word">
            {part}
          </span>
        )
      ),
    []
  );

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const textEl = textRef.current;
    const sideEl = sideRef.current;
    if (!section || !textEl) return undefined;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const pieces = Array.from(textEl.querySelectorAll('.mkt-statement-word'));
    if (!pieces.length) return undefined;

    if (reduce) {
      pieces.forEach((el) => {
        el.style.opacity = '1';
        el.style.filter = 'none';
        el.style.color = '';
      });
      return undefined;
    }

    gsap.set(pieces, { opacity: 0.22, filter: 'none', color: 'rgba(22,11,36,0.35)' });
    if (sideEl) gsap.set(sideEl, { opacity: 1, y: 0 });

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: section,
        start: 'top top',
        end: '+=110%',
        pin: true,
        scrub: 0.35,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    });

    tl.to(pieces, {
      opacity: 1,
      filter: 'blur(0px)',
      color: '#160b24',
      stagger: 0.06,
      ease: 'none',
      duration: 1,
    });

    if (sideEl) {
      const items = sideEl.querySelectorAll('li, .mkt-statement-pin__shot');
      if (items.length) {
        gsap.set(items, { opacity: 0.45, y: 10 });
        tl.to(
          items,
          { opacity: 1, y: 0, stagger: 0.08, ease: 'none', duration: 0.45 },
          0.15
        );
      }
    }

    return () => {
      tl.scrollTrigger?.kill();
      tl.kill();
    };
  }, []);

  return (
    <section ref={sectionRef} className="mkt-statement-pin" aria-label="Product story">
      <div className="mkt-statement-pin__inner">
        <div className="mkt-statement-pin__grid">
          <h2 ref={textRef} className="mkt-statement__text">
            {words}
          </h2>

          <aside ref={sideRef} className="mkt-statement-pin__side">
            <p className="mkt-statement-pin__kicker">Why teams switch</p>
            <ul className="mkt-statement-pin__list">
              {SIDE_POINTS.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <div className="mkt-statement-pin__shot">
              <img
                src="/marketing/desk-home.png"
                alt=""
                width={640}
                height={360}
                loading="lazy"
                decoding="async"
              />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
