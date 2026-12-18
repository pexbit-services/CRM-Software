import { InView } from '../motion/InView';

const SLOW_VARIANTS = {
  hidden: { opacity: 0, y: 40, filter: 'blur(12px)', scale: 0.985 },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)', scale: 1 },
};

/**
 * Slow scroll-open reveal for marketing sections.
 */
export default function MarketingReveal({
  as = 'div',
  className = '',
  delay = 0,
  style,
  children,
  ...rest
}) {
  return (
    <InView
      as={as}
      className={`mkt-reveal mkt-reveal--in ${className}`.trim()}
      delay={delay}
      style={style}
      once
      variants={SLOW_VARIANTS}
      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      viewOptions={{ once: true, margin: '0px 0px -12% 0px', amount: 0.18 }}
      {...rest}
    >
      {children}
    </InView>
  );
}
