import { useRef, useState } from 'react';
import { motion, useInView } from 'motion/react';

const defaultVariants = {
  hidden: { opacity: 0, y: 22, filter: 'blur(8px)' },
  visible: { opacity: 1, y: 0, filter: 'blur(0px)' },
};

/**
 * Motion-Primitives In View — animate when scrolled into viewport.
 * @see https://motion-primitives.com/docs/in-view
 */
export function InView({
  children,
  variants = defaultVariants,
  transition = { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  viewOptions = { once: true, margin: '0px 0px -10% 0px', amount: 0.12 },
  as = 'div',
  once = true,
  className,
  style,
  delay = 0,
  ...rest
}) {
  const ref = useRef(null);
  const isInView = useInView(ref, viewOptions);
  const [isViewed, setIsViewed] = useState(false);
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const MotionComponent = motion[as] || motion.div;

  if (reduce) {
    const Tag = as;
    return (
      <Tag className={className} style={style} {...rest}>
        {children}
      </Tag>
    );
  }

  return (
    <MotionComponent
      ref={ref}
      className={className}
      style={{ ...style, transitionDelay: undefined }}
      initial="hidden"
      animate={isInView || isViewed ? 'visible' : 'hidden'}
      variants={variants}
      transition={{ ...transition, delay: delay / 1000 }}
      onAnimationComplete={() => {
        if (once) setIsViewed(true);
      }}
      {...rest}
    >
      {children}
    </MotionComponent>
  );
}
