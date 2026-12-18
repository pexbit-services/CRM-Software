import { useEffect, useRef, useState } from 'react';
import './PinnedScrollStory.css';

/**
 * Desktop (≥768): sticky pin inside n×100svh; left panel crossfades to active item;
 * right list highlights the active row. Mobile: stacked, no pin.
 */
export default function PinnedScrollStory({ items }) {
  const wrapRef = useRef(null);
  const [active, setActive] = useState(0);
  const [isDesktop, setIsDesktop] = useState(false);
  const reduceMotion = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setIsDesktop(mq.matches);
      reduceMotion.current = reduce.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    reduce.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      reduce.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!isDesktop || !items?.length) return undefined;

    const wrap = wrapRef.current;
    if (!wrap) return undefined;

    let raf = 0;
    const n = items.length;

    const update = () => {
      raf = 0;
      const rect = wrap.getBoundingClientRect();
      const total = Math.max(wrap.offsetHeight - window.innerHeight, 1);
      const scrolled = Math.min(Math.max(-rect.top, 0), total);
      const progress = scrolled / total;
      const idx = Math.min(n - 1, Math.floor(progress * n * 0.999));
      setActive((prev) => (prev === idx ? prev : idx));
    };

    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    const lenis = window.__pexbitLenis;
    if (lenis?.on) lenis.on('scroll', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (lenis?.off) lenis.off('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [isDesktop, items]);

  if (!items?.length) return null;

  if (!isDesktop) {
    return (
      <div className="pfx-story pfx-story--stack">
        {items.map((item, i) => (
          <article key={item.id || item.title} className="pfx-story__stack-item">
            <div className="pfx-story__visual">{item.panel}</div>
            <div className="pfx-story__copy">
              <p className="pfx-story__num">{String(i + 1).padStart(2, '0')}</p>
              <h3 className="pfx-story__title">{item.title}</h3>
              <p className="pfx-story__desc">{item.description}</p>
            </div>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={wrapRef}
      className="pfx-story pfx-story--pin-wrap"
      style={{ height: `${items.length * 100}svh` }}
    >
      <div className="pfx-story__pin">
        <div className="pfx-story__grid">
          <div className="pfx-story__visuals" aria-hidden="true">
            {items.map((item, i) => (
              <div
                key={item.id || item.title}
                className={`pfx-story__panel ${i === active ? 'is-active' : ''}`}
              >
                {item.panel}
              </div>
            ))}
          </div>

          <ol className="pfx-story__list" aria-label="Features">
            {items.map((item, i) => {
              const isActive = i === active;
              return (
                <li
                  key={item.id || item.title}
                  className={`pfx-story__item ${isActive ? 'is-active' : ''}`}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <button
                    type="button"
                    className="pfx-story__item-btn"
                    onClick={() => {
                      const wrap = wrapRef.current;
                      if (!wrap) return;
                      const total = wrap.offsetHeight - window.innerHeight;
                      const target = wrap.offsetTop + (total * (i + 0.35)) / items.length;
                      window.scrollTo({
                        top: target,
                        behavior: reduceMotion.current ? 'auto' : 'smooth',
                      });
                    }}
                  >
                    <span className="pfx-story__num">{String(i + 1).padStart(2, '0')}</span>
                    <span className="pfx-story__item-body">
                      <span className="pfx-story__title">{item.title}</span>
                      <span
                        className="pfx-story__desc-wrap"
                        style={{ gridTemplateRows: isActive ? '1fr' : '0fr' }}
                      >
                        <span className="pfx-story__desc-inner">
                          <span className="pfx-story__desc">{item.description}</span>
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
