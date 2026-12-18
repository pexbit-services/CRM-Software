import { useState } from 'react';
import { PAGE_SEO } from '../../constants/marketingSeo';
import { MARKETING_FAQ } from '../../constants/marketingContent';
import MarketingLayout, { MarketingPageHero } from '../../components/marketing/MarketingLayout';
import MarketingReveal from '../../components/marketing/MarketingReveal';
import MarketingRelatedLinks from '../../components/marketing/MarketingRelatedLinks';
import {
  Disclosure,
  DisclosureTrigger,
  DisclosureContent,
} from '../../components/motion/Disclosure';

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: MARKETING_FAQ.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: {
      '@type': 'Answer',
      text: item.a,
    },
  })),
};

export default function FaqPage() {
  const [open, setOpen] = useState(0);

  return (
    <MarketingLayout seo={PAGE_SEO.faq} jsonLd={faqJsonLd}>
      <MarketingPageHero
        kicker="Support"
        title="Straight answers before you switch"
        subtitle="Trial, billing, IVR, webhooks, and day-to-day use, in plain language."
      />

      <MarketingReveal className="mkt-shell mkt-shell--readable">
        <div className="mkt-faq-list">
          {MARKETING_FAQ.map((item, i) => {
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
      </MarketingReveal>

      <MarketingRelatedLinks page="faq" title="Related pages" />
    </MarketingLayout>
  );
}
