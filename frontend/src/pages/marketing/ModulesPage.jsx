import { PAGE_SEO } from '../../constants/marketingSeo';
import { MARKETING_MODULES } from '../../constants/marketingContent';
import MarketingLayout, { MarketingPageHero } from '../../components/marketing/MarketingLayout';
import MarketingRelatedLinks from '../../components/marketing/MarketingRelatedLinks';
import { AnimatedGroup } from '../../components/motion/AnimatedGroup';
import { HoverCard } from '../../components/motion/HoverCard';
import { Spotlight } from '../../components/motion/Spotlight';
import { Tilt } from '../../components/motion/Tilt';

export default function ModulesPage() {
  return (
    <MarketingLayout seo={PAGE_SEO.modules}>
      <MarketingPageHero
        kicker="Workspace map"
        title="Seven modules. One shared lead record."
        subtitle="Calls, notes, follow-ups, and reports all point at the same customer, so the floor stays aligned."
      />

      <div className="mkt-shell">
        <AnimatedGroup className="mkt-module-grid" preset="blur-slide" asChild="div">
          {MARKETING_MODULES.map((m, i) => (
            <Tilt key={m.id} rotationFactor={4} className="mkt-module-tilt">
              <HoverCard as="article" className="mkt-module-card mkt-hover-card" id={m.id}>
                <Spotlight size={200} className="mkt-hover-card__spot" />
                <div className="mkt-module-card__top">
                  <span className="mkt-module-card__n">{String(i + 1).padStart(2, '0')}</span>
                  <span className="mkt-module-card__tag">{m.tag}</span>
                </div>
                <h2>{m.name}</h2>
                <p className="mkt-module-card__summary">{m.summary}</p>
                <p className="mkt-module-card__who">
                  Best for <strong>{m.forWho}</strong>
                </p>
                <ul>
                  {m.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </HoverCard>
            </Tilt>
          ))}
        </AnimatedGroup>
      </div>

      <MarketingRelatedLinks page="modules" title="Related pages" />
    </MarketingLayout>
  );
}
