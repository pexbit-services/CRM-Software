import { Link } from 'react-router-dom';
import BrandLogo from '../BrandLogo';
import brand from '../../config/brand';

export default function MarketingFooter() {
  return (
    <footer className="mkt-footer mkt-footer--prime">
      <div className="mkt-shell">
        <div className="mkt-footer__top">
          <div className="mkt-footer__brand">
            <Link to="/" className="mkt-footer__logo" aria-label={brand.name}>
              <span className="mkt-footer__logo-plate">
                <BrandLogo size="sm" variant="light" />
              </span>
            </Link>
            <p>
              One desk for leads, IVR calls, follow-ups, and reports. Built for Indian sales floors
              that need the team working from the same pipeline.
            </p>
          </div>

          <nav className="mkt-footer__cols" aria-label="Footer">
            <div>
              <h4>Product</h4>
              <Link to="/">Home</Link>
              <Link to="/features">Features</Link>
              <Link to="/features#ivr-calls">IVR calling</Link>
              <Link to="/modules">Modules</Link>
              <Link to="/pricing">Pricing</Link>
            </div>
            <div>
              <h4>Company</h4>
              <a href="/#demo">Book a demo</a>
              <Link to="/faq">FAQ</Link>
              <Link to="/login">Log in</Link>
              <Link to="/login?mode=register">Start free trial</Link>
            </div>
            <div>
              <h4>Legal</h4>
              <a href={`mailto:${brand.supportEmail}`}>Contact</a>
              <a href="/llms.txt">llms.txt</a>
              <a href="/sitemap.xml">Sitemap</a>
              <p className="mkt-footer__chips">
                <span>Real estate</span>
                <span>Ed-tech</span>
                <span>Local services</span>
                <span>B2B sales</span>
              </p>
            </div>
          </nav>
        </div>

        <div className="mkt-footer__bar">
          <p>
            © {new Date().getFullYear()} {brand.name}
          </p>
          <p>
            Support: <a href={`mailto:${brand.supportEmail}`}>{brand.supportEmail}</a>
            {' · '}
            <a
              href="https://pexbit.in"
              target="_blank"
              rel="noopener noreferrer"
              className="mkt-footer__agency"
            >
              Website &amp; software services
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
