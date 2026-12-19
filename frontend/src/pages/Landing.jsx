import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import MarketingLayout from '../components/marketing/MarketingLayout';
import MarketingReveal from '../components/marketing/MarketingReveal';
import MarketingBtn from '../components/marketing/MarketingBtn';
import CrmDemoForm from '../components/marketing/CrmDemoForm';
import Hero from '../components/marketing/Hero';
import { AnimatedGroup } from '../components/motion/AnimatedGroup';
import { InfiniteSlider } from '../components/motion/InfiniteSlider';
import { InView } from '../components/motion/InView';
import { Disclosure, DisclosureTrigger, DisclosureContent } from '../components/motion/Disclosure';
import SpotlightCard from '../components/react-bits/SpotlightCard/SpotlightCard';
import BlurText from '../components/react-bits/BlurText/BlurText';
import GradientText from '../components/react-bits/GradientText/GradientText';
import Magnet from '../components/react-bits/Magnet/Magnet';
import DecryptedText from '../components/react-bits/DecryptedText/DecryptedText';
import CircularGallery from '../components/react-bits/CircularGallery/CircularGallery';
import MarketingStatement from '../components/marketing/MarketingStatement';
import MarketingSpotlight from '../components/marketing/MarketingSpotlight';
import { scrollMarketingTo } from '../components/marketing/MarketingSmoothScroll';
import { MKT_GRADIENT_TEXT } from '../constants/marketingBrand';

const TOUR_CURSOR_SHOTS = [
  {
    src: '/marketing/desk-dashboard.png',
    caption: 'Command Center',
    hint: 'Pipeline health, next calls, and floor shortcuts on one desk',
  },
  {
    src: '/marketing/desk-customers.png',
    caption: 'Lead Vault',
    hint: 'Table or Kanban — status, owner, and Pulse score together',
  },
  {
    src: '/marketing/desk-call-logs.png',
    caption: 'Call Logs',
    hint: 'IVR history and recordings stay on the customer timeline',
  },
  {
    src: '/marketing/desk-calendar.png',
    caption: 'Calendar',
    hint: 'Assign meetings and deadlines with remarks on any date',
  },
  {
    src: '/marketing/desk-copilot.png',
    caption: 'Sales Copilot',
    hint: 'Pex AI drafts follow-ups and surfaces who needs a call now',
  },
  {
    src: '/marketing/desk-home.png',
    caption: 'Home desk',
    hint: 'Today’s follow-ups, funnel, and quick moves in one view',
  },
];

const GALLERY_ITEMS = TOUR_CURSOR_SHOTS.map((shot) => ({
  image: shot.src,
  text: shot.caption,
  description: shot.hint,
}));
import { PAGE_SEO, SITE_NAME, SITE_URL } from '../constants/marketingSeo';
import {
  LANDING_CALLING_POINTS,
  LANDING_EXCEL_COMPARE,
  LANDING_FAQS,
  LANDING_FEATURES,
  LANDING_INDUSTRIES,
  LANDING_MANAGEMENT_POINTS,
  LANDING_PRICING_PLANS,
  LANDING_PROBLEMS,
  LANDING_QUOTES,
  LANDING_SPOTLIGHT,
  LANDING_TRUST,
} from '../constants/marketingContent';

function scrollToDemo() {
  scrollMarketingTo('#demo', { offset: -24 });
}

function DemoCta({ className = 'mkt-btn mkt-btn--gold', children = 'Book a Demo' }) {
  return (
    <MarketingBtn
      href="#demo"
      className={className}
      onClick={(e) => {
        e.preventDefault();
        scrollToDemo();
      }}
    >
      {children}
    </MarketingBtn>
  );
}

function LandingFaqList({ items }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="mkt-faq-list">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <Disclosure
            key={item.q}
            open={isOpen}
            onOpenChange={(next) => setOpen(next ? i : -1)}
            className={`mkt-faq-item ${isOpen ? 'is-open' : ''}`}
          >
            <DisclosureTrigger>
              <button type="button" aria-expanded={isOpen}>
                <span>{item.q}</span>
                <span className="mkt-faq-item__icon" aria-hidden="true">
                  {isOpen ? '−' : '+'}
                </span>
              </button>
            </DisclosureTrigger>
            <DisclosureContent className="mkt-faq-item__panel">
              <p>{item.a}</p>
            </DisclosureContent>
          </Disclosure>
        );
      })}
    </div>
  );
}

function QuoteCarousel({ items }) {
  const [index, setIndex] = useState(0);
  const quote = items[index] || items[0];

  useEffect(() => {
    if (items.length < 2) return undefined;
    const t = window.setInterval(() => {
      setIndex((i) => (i + 1) % items.length);
    }, 5600);
    return () => window.clearInterval(t);
  }, [items.length]);

  return (
    <div className="mkt-quote-carousel">
      <blockquote key={quote.quote} className="mkt-quote-carousel__quote">
        <p>“{quote.quote}”</p>
        <footer>
          <strong>{quote.name}</strong>
          <span>{quote.role}</span>
        </footer>
      </blockquote>
      {items.length > 1 ? (
        <div className="mkt-quote-carousel__nav" aria-label="Quote navigation">
          <button
            type="button"
            aria-label="Previous quote"
            onClick={() => setIndex((i) => (i - 1 + items.length) % items.length)}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Next quote"
            onClick={() => setIndex((i) => (i + 1) % items.length)}
          >
            →
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function Landing() {
  const { hash } = useLocation();

  useEffect(() => {
    if (hash === '#demo' || hash === '#tour') {
      const id = hash.slice(1);
      requestAnimationFrame(() => {
        scrollMarketingTo(`#${id}`, { offset: -24 });
      });
    }
  }, [hash]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'SoftwareApplication',
        name: SITE_NAME,
        applicationCategory: 'BusinessApplication',
        operatingSystem: 'Web',
        url: SITE_URL,
        description: PAGE_SEO.home.description,
        offers: {
          '@type': 'Offer',
          priceCurrency: 'INR',
          availability: 'https://schema.org/InStock',
          url: `${SITE_URL}/#pricing`,
          description: 'Contact for current plan pricing',
        },
      },
      {
        '@type': 'FAQPage',
        mainEntity: LANDING_FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      },
    ],
  };

  return (
    <MarketingLayout seo={PAGE_SEO.home} jsonLd={jsonLd}>
      <Hero />

      <MarketingStatement />

      <div className="mkt-spotlight-wrap">
        <MarketingSpotlight items={LANDING_SPOTLIGHT} />
      </div>

      <MarketingReveal as="section" className="mkt-section mkt-problem" delay={40}>
        <div className="mkt-section__head mkt-section__head--left">
          <p className="mkt-kicker">
            <DecryptedText
              text="The cost of chaos"
              animateOn="view"
              speed={35}
              maxIterations={12}
              sequential
            />
          </p>
          <h2>
            <BlurText
              text="Where Are Your Leads Getting Lost?"
              animateBy="words"
              delay={28}
              blur={10}
            />
          </h2>
        </div>
        <ul className="mkt-problem-list">
          {LANDING_PROBLEMS.map((item, i) => (
            <InView
              key={item.title}
              as="li"
              className="mkt-problem-card"
              delay={i * 110}
              viewOptions={{ once: true, margin: '0px 0px -8% 0px', amount: 0.25 }}
              variants={{
                hidden: { opacity: 0, y: 36, filter: 'blur(10px)' },
                visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
              }}
            >
              <SpotlightCard
                className="mkt-bits-spot-card mkt-problem-card__inner"
                spotlightColor="rgba(161, 0, 255, 0.35)"
                intensity={0.18}
                spotlightSize={240}
              >
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </SpotlightCard>
            </InView>
          ))}
        </ul>
      </MarketingReveal>

      <MarketingReveal
        as="section"
        id="tour"
        className="mkt-section mkt-section--inset mkt-product-demo"
        delay={80}
      >
        <div className="mkt-section__head">
          <p className="mkt-kicker">Product tour</p>
          <h2>
            <BlurText text="See Pexbit CRM in Action" animateBy="words" delay={28} blur={10} />
          </h2>
          <p className="mkt-section__sub">
            Scroll or drag the collection — desk screens open as you move. Then book a live
            walkthrough.
          </p>
        </div>
        <div className="mkt-circular-wrap" aria-label="Scrollable product screenshots">
          <CircularGallery
            items={GALLERY_ITEMS}
            bend={2.4}
            borderRadius={0.06}
            textColor="#160b24"
            scrollSpeed={2.2}
            scrollEase={0.06}
            itemSize={0.92}
            itemAspect={1.55}
            gap={0.22}
            wave={0.6}
            fadeEdges={0.14}
            shadow={0.2}
            grayscale={false}
            showTitles
            snap
            autoScroll={0}
            openOnClick
            className="mkt-circular-gallery"
          />
        </div>
        <div className="mkt-desk-gallery mkt-desk-gallery--stack" aria-label="Desk screens">
          {TOUR_CURSOR_SHOTS.map((shot, i) => (
            <InView
              key={shot.caption}
              as="figure"
              className="mkt-desk-gallery__item"
              delay={i * 70}
              viewOptions={{ once: true, margin: '0px 0px -8% 0px', amount: 0.2 }}
              variants={{
                hidden: { opacity: 0, y: 36, scale: 0.98, filter: 'blur(8px)' },
                visible: { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' },
              }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mkt-desk-gallery__frame">
                <img
                  src={shot.src}
                  alt=""
                  width={1024}
                  height={640}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                />
              </div>
              <figcaption>
                <strong>{shot.caption}</strong>
                <span>{shot.hint}</span>
              </figcaption>
            </InView>
          ))}
        </div>
        <p className="mkt-section__link mkt-section__link--center">
          <DemoCta className="mkt-btn mkt-btn--gold mkt-btn--pill mkt-btn--sm">
            Book a live walkthrough
          </DemoCta>
        </p>
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section mkt-section--bits" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">Features</p>
          <h2>
            <BlurText
              text="Everything Your Sales Team Needs"
              animateBy="words"
              delay={30}
              blur={10}
            />
          </h2>
        </div>
        <AnimatedGroup className="mkt-feature-teaser" preset="zoom" asChild="div">
          {LANDING_FEATURES.map((f) => (
            <SpotlightCard
              key={f.title}
              className="mkt-hover-card mkt-bits-spot-card"
              spotlightColor="rgba(161, 0, 255, 0.55)"
              intensity={0.22}
              spotlightSize={280}
              borderGlow={0.75}
              proximity={100}
            >
              <h3>
                <GradientText
                  colors={MKT_GRADIENT_TEXT}
                  animationSpeed={9}
                  className="mkt-bits-grad"
                >
                  {f.title}
                </GradientText>
              </h3>
              <p>{f.text}</p>
            </SpotlightCard>
          ))}
        </AnimatedGroup>
        <p className="mkt-section__link mkt-section__link--center">
          <Magnet padding={60} magnetStrength={2} wrapperClassName="mkt-bits-magnet">
            <MarketingBtn to="/features" className="mkt-btn mkt-btn--ghost" trail={false}>
              Explore all features
            </MarketingBtn>
          </Magnet>
        </p>
      </MarketingReveal>

      <MarketingReveal
        as="section"
        className="mkt-section mkt-section--inset mkt-section--bits"
        delay={40}
      >
        <div className="mkt-section__head">
          <p className="mkt-kicker">Calling</p>
          <h2>
            <BlurText
              text="Every Call. Connected to Every Lead."
              animateBy="words"
              delay={28}
              blur={10}
            />
          </h2>
          <p className="mkt-section__sub">
            IVR click-to-call from the lead profile keeps conversations, duration, and recordings on
            the same customer timeline.
          </p>
        </div>
        <AnimatedGroup className="mkt-benefit-grid" preset="slide" asChild="div">
          {LANDING_CALLING_POINTS.map((item) => (
            <SpotlightCard
              key={item.title}
              className="mkt-benefit-card mkt-hover-card mkt-bits-spot-card"
              spotlightColor="rgba(196, 77, 255, 0.5)"
              intensity={0.2}
              spotlightSize={260}
            >
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </SpotlightCard>
          ))}
        </AnimatedGroup>
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section mkt-section--bits" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">Management</p>
          <h2>
            <BlurText
              text="Know What Your Sales Team Is Doing"
              animateBy="words"
              delay={28}
              blur={10}
            />
          </h2>
        </div>
        <AnimatedGroup className="mkt-benefit-grid" preset="bounce" asChild="div">
          {LANDING_MANAGEMENT_POINTS.map((item) => (
            <SpotlightCard
              key={item.title}
              className="mkt-benefit-card mkt-hover-card mkt-bits-spot-card"
              spotlightColor="rgba(161, 0, 255, 0.45)"
              intensity={0.2}
              spotlightSize={260}
            >
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </SpotlightCard>
          ))}
        </AnimatedGroup>
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section mkt-section--inset" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">Industries</p>
          <h2>Built for Businesses Like Yours</h2>
        </div>
        <InfiniteSlider gap={16} speed={42} speedOnHover={18} className="mkt-industry-slider">
          {LANDING_INDUSTRIES.map((item) => (
            <article key={item.name} className="mkt-industry-card mkt-industry-card--slide">
              <h3>{item.name}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </InfiniteSlider>
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section mkt-versus" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">Compare</p>
          <h2>Excel vs Pexbit CRM</h2>
        </div>
        <div className="mkt-compare-wrap">
          <table className="mkt-compare mkt-compare--versus">
            <thead>
              <tr>
                <th>Capability</th>
                <th>Excel / Sheets</th>
                <th>Pexbit CRM</th>
              </tr>
            </thead>
            <tbody>
              {LANDING_EXCEL_COMPARE.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  <td>{row.excel}</td>
                  <td className="mkt-compare__us">{row.crm}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </MarketingReveal>

      <MarketingReveal
        as="section"
        id="pricing"
        className="mkt-section mkt-plan-showcase"
        delay={40}
      >
        <div className="mkt-section__head">
          <p className="mkt-kicker">Pricing</p>
          <h2>Choose Your Plan</h2>
          <p className="mkt-section__sub">
            Plan names match the product. Final public prices are marked TODO — book a demo for a
            quote that fits your team size.
          </p>
        </div>
        <AnimatedGroup className="mkt-plan-showcase__grid" preset="scale" asChild="div">
          {LANDING_PRICING_PLANS.map((plan) => (
            <SpotlightCard
              key={plan.id}
              className={`mkt-plan-card mkt-hover-card mkt-bits-spot-card ${plan.popular ? 'mkt-plan-card--popular' : ''}`}
              spotlightColor={plan.popular ? 'rgba(255, 79, 163, 0.45)' : 'rgba(161, 0, 255, 0.4)'}
              intensity={0.24}
              spotlightSize={300}
              borderGlow={0.8}
            >
              {plan.popular && <span className="mkt-plan-card__badge">Most teams</span>}
              <span className="mkt-plan-card__tag">{plan.tag}</span>
              <h3>{plan.name}</h3>
              <p className="mkt-plan-card__price">{plan.price}</p>
              <p className="mkt-plan-card__headline">{plan.blurb}</p>
              <ul>
                {plan.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <DemoCta className="mkt-btn mkt-btn--ghost mkt-btn--sm">Book a Demo</DemoCta>
            </SpotlightCard>
          ))}
        </AnimatedGroup>
        <p className="mkt-section__link mkt-section__link--center">
          Prefer self-serve? <Link to="/pricing">See detailed plan comparison</Link>
        </p>
      </MarketingReveal>

      <MarketingReveal
        as="section"
        className="mkt-section mkt-section--inset mkt-quotes"
        delay={40}
      >
        <div className="mkt-section__head">
          <p className="mkt-kicker">Trusted on the floor</p>
          <h2>What sales desks say after they leave Excel</h2>
        </div>
        <QuoteCarousel items={LANDING_QUOTES} />
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section mkt-section--inset mkt-trust" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">Trust</p>
          <h2>Implementation, migration, security &amp; support</h2>
          <p className="mkt-section__sub">
            Your CRM holds business data. Here is how we get you live and keep the desk safe.
          </p>
        </div>
        <div className="mkt-trust-grid">
          <article className="mkt-trust-card">
            <h3>{LANDING_TRUST.implementation.title}</h3>
            <ol>
              {LANDING_TRUST.implementation.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </article>
          <article className="mkt-trust-card">
            <h3>{LANDING_TRUST.migration.title}</h3>
            <p>{LANDING_TRUST.migration.text}</p>
          </article>
          <article className="mkt-trust-card">
            <h3>{LANDING_TRUST.security.title}</h3>
            <ul>
              {LANDING_TRUST.security.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </article>
          <article className="mkt-trust-card">
            <h3>{LANDING_TRUST.support.title}</h3>
            <p>{LANDING_TRUST.support.text}</p>
          </article>
        </div>
      </MarketingReveal>

      <MarketingReveal as="section" className="mkt-section" delay={40}>
        <div className="mkt-section__head">
          <p className="mkt-kicker">FAQ</p>
          <h2>Questions Before You Get Started</h2>
        </div>
        <LandingFaqList items={LANDING_FAQS} />
      </MarketingReveal>

      <MarketingReveal
        as="section"
        className="mkt-section mkt-final-cta mkt-final-cta--prime"
        delay={50}
      >
        <div className="mkt-shell mkt-final-cta__inner">
          <div className="mkt-final-cta__copy">
            <p className="mkt-kicker">Next step</p>
            <h2>Book a demo</h2>
            <p>
              Tell us your industry and team size. We walk the CRM on your use cases — leads,
              calling, and follow-ups.
            </p>
            <QuoteCarousel items={LANDING_QUOTES} />
          </div>
          <CrmDemoForm id="demo" />
        </div>
      </MarketingReveal>
    </MarketingLayout>
  );
}
