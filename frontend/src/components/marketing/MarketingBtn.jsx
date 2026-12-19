import { Link } from 'react-router-dom';
import { Magnetic } from '../motion/Magnetic';
import { BorderTrail } from '../motion/BorderTrail';
import { cn } from '../../lib/cn';

/**
 * Marketing CTA with Magnetic pull + optional Border Trail (gold buttons).
 */
export default function MarketingBtn({
  children,
  className = 'mkt-btn mkt-btn--gold',
  to,
  href,
  onClick,
  trail = true,
  magnetic = true,
  intensity = 0.3,
  type = 'button',
  ...rest
}) {
  const isGold = String(className).includes('mkt-btn--gold');
  const showTrail = trail && isGold;

  const inner = (() => {
    const shared = {
      className: cn('mkt-btn-motion__face', className),
      onClick,
      ...rest,
    };
    if (to)
      return (
        <Link to={to} {...shared}>
          {children}
        </Link>
      );
    if (href)
      return (
        <a href={href} {...shared}>
          {children}
        </a>
      );
    return (
      <button type={type} {...shared}>
        {children}
      </button>
    );
  })();

  const shell = (
    <span className={cn('mkt-btn-motion', showTrail && 'mkt-btn-motion--trail')}>
      {showTrail ? (
        <BorderTrail
          size={36}
          className="mkt-btn-motion__trail"
          transition={{ repeat: Infinity, duration: 4.5, ease: 'linear' }}
        />
      ) : null}
      {inner}
    </span>
  );

  if (!magnetic) return shell;

  return (
    <Magnetic intensity={intensity} range={110} className="mkt-btn-motion__mag">
      {shell}
    </Magnetic>
  );
}
