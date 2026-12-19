import { useEffect } from 'react';
import { motion, useMotionTemplate, useMotionValue, useSpring } from 'motion/react';
import BlurText from '../react-bits/BlurText/BlurText';
import GradientText from '../react-bits/GradientText/GradientText';
import Magnet from '../react-bits/Magnet/Magnet';
import RotatingText from '../react-bits/RotatingText/RotatingText';
import CountUp from '../react-bits/CountUp/CountUp';
import { InView } from '../motion/InView';
import { MKT_GRADIENT_TEXT } from '../../constants/marketingBrand';
import { LANDING_HERO_STATS, LANDING_INDUSTRIES } from '../../constants/marketingContent';
import { scrollMarketingTo } from './MarketingSmoothScroll';

function scrollToId(id) {
  scrollMarketingTo(`#${id}`, { offset: -24 });
}

const ROTATE_PHRASES = ['missed follow-ups', 'cold leads', 'Excel chaos', 'guesswork'];

/**
 * Light-only marketing hero — CRM desk screenshot + PrimeSec-style structure.
 */
export default function Hero() {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 90, damping: 20 });
  const sy = useSpring(my, { stiffness: 90, damping: 20 });
  const worldTransform = useMotionTemplate`translate3d(${sx}px, ${sy}px, 0)`;

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(pointer: fine)');
    if (reduce.matches || !fine.matches) return undefined;
    const onMove = (e) => {
      mx.set((e.clientX / window.innerWidth - 0.5) * 10);
      my.set((e.clientY / window.innerHeight - 0.5) * 8);
    };
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, [mx, my]);

  return (
    <header className="mkt-hero3d mkt-hero3d--bits mkt-hero3d--prime mkt-hero3d--light">
      <motion.div
        className="mkt-hero3d__world"
        aria-hidden="true"
        style={{ transform: worldTransform }}
      >
        <div className="mkt-hero3d__world-glow" />
        <div className="mkt-hero3d__world-stage">
          <div className="mkt-hero3d__world-grid mkt-hero3d__world-grid--a" />
          <div className="mkt-hero3d__world-grid mkt-hero3d__world-grid--b" />
        </div>
      </motion.div>

      <div className="mkt-hero3d__layout">
        <InView
          as="section"
          className="mkt-hero3d__copy"
          delay={40}
          variants={{
            hidden: { opacity: 0, y: 28, filter: 'blur(8px)' },
            visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
          }}
        >
          <p className="mkt-kicker mkt-hero3d__kicker">Pexbit CRM</p>
          <h1 className="mkt-hero3d__title mkt-hero3d__title--prime">
            <span className="mkt-hero3d__title-line">
              <BlurText text="Sales ops." animateBy="words" delay={35} blur={10} />
            </span>
            <span className="mkt-hero3d__title-line mkt-hero3d__title-line--second">
              <BlurText text="In its prime." animateBy="words" delay={55} blur={10} />
            </span>
            <span className="mkt-hero3d__title-rotate" aria-label="Built to end missed follow-ups">
              <span className="mkt-hero3d__title-rotate-label">Built to end</span>
              <RotatingText
                texts={ROTATE_PHRASES}
                mainClassName="mkt-hero3d__rotating"
                staggerFrom="last"
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '-120%', opacity: 0 }}
                staggerDuration={0.02}
                splitBy="characters"
                rotationInterval={2600}
                transition={{ type: 'spring', damping: 30, stiffness: 340 }}
              />
            </span>
          </h1>

          <p className="mkt-hero3d__lead">
            Manage leads, track calls, and schedule follow-ups from one desk.{' '}
            <GradientText colors={MKT_GRADIENT_TEXT} animationSpeed={6} className="mkt-bits-grad">
              Pex AI
            </GradientText>{' '}
            drafts the next move before a lead goes cold.
          </p>

          <div className="mkt-hero3d__cta">
            <Magnet padding={80} magnetStrength={2.2} wrapperClassName="mkt-bits-magnet">
              <a
                className="mkt-btn mkt-btn--gold mkt-btn--pill mkt-hero3d__cta-3d"
                href="#demo"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId('demo');
                }}
              >
                Book a demo
              </a>
            </Magnet>
            <Magnet padding={60} magnetStrength={1.6} wrapperClassName="mkt-bits-magnet">
              <a
                className="mkt-btn mkt-btn--ghost mkt-btn--pill"
                href="#tour"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId('tour');
                }}
              >
                See the desk
              </a>
            </Magnet>
          </div>

          <p className="mkt-hero3d__trial">
            <span className="mkt-hero3d__dot" aria-hidden="true" />
            10-day full workspace trial. No card needed.
          </p>
        </InView>

        <InView
          as="section"
          className="mkt-hero-shot"
          aria-label="Pexbit CRM desk preview"
          delay={140}
          variants={{
            hidden: { opacity: 0, y: 36, scale: 0.97, filter: 'blur(8px)' },
            visible: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
          }}
        >
          <figure className="mkt-hero-shot__frame">
            <img
              src="/marketing/desk-copilot.png?v=logo5"
              alt="Pexbit CRM with Sales Copilot and Pex AI on the desk"
              width={1044}
              height={531}
              decoding="async"
            />
            <span className="mkt-hero-shot__badge" aria-hidden="true">
              Pex AI
            </span>
          </figure>
        </InView>
      </div>

      <div className="mkt-hero-proof">
        <div className="mkt-hero-stats" aria-label="Product highlights">
          {LANDING_HERO_STATS.map((stat, i) => (
            <InView
              key={stat.label}
              as="div"
              className="mkt-hero-stats__item"
              delay={80 + i * 70}
              variants={{
                hidden: { opacity: 0, y: 22, filter: 'blur(8px)' },
                visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
              }}
              transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            >
              <strong className="mkt-hero-stats__value">
                <CountUp
                  to={stat.value}
                  duration={1.5}
                  delay={i * 0.08}
                  suffix={stat.suffix || ''}
                  className="mkt-hero-stats__count"
                />
              </strong>
              <span className="mkt-hero-stats__label">{stat.label}</span>
            </InView>
          ))}
        </div>

        <div className="mkt-hero-trust">
          <p className="mkt-hero-trust__label">Built for desks like yours</p>
          <ul className="mkt-hero-trust__wrap">
            {LANDING_INDUSTRIES.map((item) => (
              <li key={item.name}>
                <span className="mkt-hero-trust__chip">{item.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </header>
  );
}
