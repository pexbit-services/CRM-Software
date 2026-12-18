import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PAGE_SEO } from '../../constants/marketingSeo';
import MarketingSEO from '../../components/marketing/MarketingSEO';
import MarketingNavbar from '../../components/marketing/MarketingNavbar';
import MarketingFooter from '../../components/marketing/MarketingFooter';
import { MarketingCtaBand } from '../../components/marketing/MarketingLayout';
import FeaturesSmoothScroll from '../../components/features/FeaturesSmoothScroll';
import { ScrollProgress } from '../../components/motion/ScrollProgress';
import FeaturesSection from '../../components/features/FeaturesSection';
import { applyThemeVars } from '../../components/features/theme';
import '../../components/features/features-page.css';

/**
 * /features — white SaaS layout + pinned scroll story.
 */
export default function FeaturesPage() {
  useEffect(() => {
    applyThemeVars();
    const root = document.documentElement;
    root.classList.add('light');
    root.classList.remove('dark');
    root.dataset.mktLightLock = '1';
    return () => {
      delete root.dataset.mktLightLock;
    };
  }, []);

  return (
    <div className="pfx-page mkt-page mkt-page--light-only">
      <MarketingSEO {...PAGE_SEO.features} />
      <FeaturesSmoothScroll />
      <ScrollProgress className="pfx-scroll-progress" />
      <MarketingNavbar />

      <main className="pfx-main">
        <header className="pfx-hero">
          <div className="pfx-hero__inner">
            <h1 className="pfx-hero__title">CRM features that keep the floor moving</h1>
            <p className="pfx-hero__sub">
              Lead Vault, Pulse, round-robin, Follow-up Radar, and IVR calling — one desk for Indian
              sales teams.
            </p>
            <Link to="/login?mode=register" className="pfx-btn pfx-btn--primary">
              Start free trial
            </Link>
          </div>
        </header>

        <FeaturesSection />
      </main>

      <MarketingCtaBand
        title="Try it free for 10 days"
        text="Create a workspace, invite your team, and pay only when the trial ends."
        primaryLabel="Start 10-Day Free Trial"
        primaryTo="/login?mode=register"
        secondaryLabel="Read FAQ"
        secondaryTo="/faq"
      />
      <MarketingFooter />
    </div>
  );
}
