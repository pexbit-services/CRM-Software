import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Text Shimmer — moving highlight across text.
 * @see https://motion-primitives.com/docs/text-shimmer
 */
function TextShimmerComponent({
  children,
  as: Component = 'span',
  className,
  duration = 2.4,
  spread = 2,
}) {
  const MotionComponent = motion.create(Component);
  const dynamicSpread = useMemo(() => String(children).length * spread, [children, spread]);

  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return (
      <Component className={className}>{children}</Component>
    );
  }

  return (
    <MotionComponent
      className={cn(
        'relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent',
        '[background-repeat:no-repeat,padding-box]',
        className
      )}
      initial={{ backgroundPosition: '100% center' }}
      animate={{ backgroundPosition: '0% center' }}
      transition={{
        repeat: Infinity,
        duration,
        ease: 'linear',
      }}
      style={{
        '--spread': `${dynamicSpread}px`,
        '--base-color': 'var(--mkt-shimmer-base, #a100ff)',
        '--base-gradient-color': 'var(--mkt-shimmer-hi, #ffffff)',
        backgroundImage:
          'linear-gradient(90deg, #0000 calc(50% - var(--spread)), var(--base-gradient-color), #0000 calc(50% + var(--spread))), linear-gradient(var(--base-color), var(--base-color))',
      }}
    >
      {children}
    </MotionComponent>
  );
}

export const TextShimmer = React.memo(TextShimmerComponent);
