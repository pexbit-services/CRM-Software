import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import MarketingSEO from './MarketingSEO';
import MarketingNavbar from './MarketingNavbar';
import MarketingFooter from './MarketingFooter';
import MarketingReveal from './MarketingReveal';
import MarketingBtn from './MarketingBtn';
import MarketingLoader from './MarketingLoader';
import MarketingSmoothScroll, { scrollMarketingTo } from './MarketingSmoothScroll';
import { ScrollProgress } from '../motion/ScrollProgress';
import { TextLoop } from '../motion/TextLoop';
import BlurText from '../react-bits/BlurText/BlurText';
import GradientText from '../react-bits/GradientText/GradientText';
import Magnet from '../react-bits/Magnet/Magnet';
import { MKT_GRADIENT_TEXT } from '../../constants/marketingBrand';

const HERO_LOOPS = [
  'leads, IVR calls, and follow-ups',
  'one desk for the whole sales floor',
  'Pulse scoring and live reports',
  'round-robin and clear ownership',
];

/** Marketing is light-only — no dark theme toggle or dark marketing chrome. */
export default function MarketingLayout({ seo, children, jsonLd, showTrialCta = true }) {
  const { pathname } = useLocation();
  const [booting, setBooting] = useState(true);

  useEffect(() => {
    setBooting(true);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const t = window.setTimeout(() => setBooting(false), reduce ? 180 : 1600);
    scrollMarketingTo(0, { immediate: true });
    return () => window.clearTimeout(t);
  }, [pathname]);

  // Marketing is light-only — keep html.light so dark-theme white text never wins
  useEffect(() => {
    const root = document.documentElement;
    const prev = root.classList.contains('dark')
      ? 'dark'
      : root.classList.contains('light')
        ? 'light'
        : null;
    root.classList.remove('dark');
    root.classList.add('light');
    root.dataset.mktLightLock = '1';
    return () => {
      delete root.dataset.mktLightLock;
      if (prev === 'dark') {
        root.classList.remove('light');
        root.classList.add('dark');
      }
    };
  }, []);

  return (
    <div
      className={`mkt-page mkt-page--bits mkt-page--light-only ${booting ? 'mkt-page--booting' : 'mkt-page--ready'}`}
      data-bits-theme="light"
    >
      <MarketingSmoothScroll paused={booting} />
      <MarketingLoader active={booting} />
      <ScrollProgress />

      <MarketingSEO {...seo} jsonLd={jsonLd} />
      <MarketingNavbar />
      <main className="mkt-main">{children}</main>
      {showTrialCta ? (
        <MarketingCtaBand
          title="Try it free for 10 days"
          text="Create a workspace, invite your team, and pay only when the trial ends."
          primaryLabel="Start 10-Day Free Trial"
          primaryTo="/login?mode=register"
          secondaryLabel="Read FAQ"
          secondaryTo="/faq"
        />
      ) : null}
      <MarketingFooter />
    </div>
  );
}

export function MarketingPageHero({ kicker, title, subtitle, children, loopPhrases }) {
  const loops = loopPhrases || HERO_LOOPS;
  const titleText = typeof title === 'string' ? title : 'Pexbit CRM';
  return (
    <MarketingReveal as="header" className="mkt-page-hero mkt-page-hero--bits">
      <div className="mkt-shell mkt-shell--narrow">
        {kicker && <p className="mkt-kicker">{kicker}</p>}
        <h1 className="mkt-page-hero__title-fx">
          <BlurText text={titleText} animateBy="words" direction="top" delay={40} blur={12} />
        </h1>
        <p className="mkt-page-hero__loop-line">
          Built for{' '}
          <TextLoop interval={2.6} className="mkt-page-hero__loop-item">
            {loops.map((phrase) => (
              <span key={phrase}>{phrase}</span>
            ))}
          </TextLoop>
        </p>
        {subtitle && (
          <p className="mkt-page-hero__sub">
            <GradientText
              colors={MKT_GRADIENT_TEXT}
              animationSpeed={7}
              variant="flow"
              className="mkt-bits-grad"
            >
              {subtitle}
            </GradientText>
          </p>
        )}
        {children}
      </div>
    </MarketingReveal>
  );
}

export function MarketingCtaBand({
  title,
  text,
  primaryLabel = 'Start free trial',
  primaryTo = '/login?mode=register',
  secondaryLabel,
  secondaryTo,
}) {
  const { pathname } = useLocation();
  const secTo = secondaryTo || (pathname === '/pricing' ? '/faq' : '/pricing');
  const secLabel = secondaryLabel || (pathname === '/pricing' ? 'Read FAQ' : 'View pricing');

  return (
    <MarketingReveal as="section" className="mkt-cta-band" delay={80}>
      <div className="mkt-shell">
        <div className="mkt-cta-band__inner">
          <div className="mkt-cta-band__content">
            <h2>
              <BlurText text={title} animateBy="words" delay={35} blur={10} />
            </h2>
            <p>{text}</p>
            <div className="mkt-cta-band__actions">
              <Magnet padding={70} magnetStrength={2.4} wrapperClassName="mkt-bits-magnet">
                <MarketingBtn to={primaryTo} className="mkt-btn mkt-btn--gold">
                  {primaryLabel}
                </MarketingBtn>
              </Magnet>
              <Magnet padding={55} magnetStrength={1.8} wrapperClassName="mkt-bits-magnet">
                <MarketingBtn
                  to={secTo}
                  className="mkt-btn mkt-btn--ghost"
                  trail={false}
                  intensity={0.22}
                >
                  {secLabel}
                </MarketingBtn>
              </Magnet>
            </div>
          </div>
        </div>
      </div>
    </MarketingReveal>
  );
}
