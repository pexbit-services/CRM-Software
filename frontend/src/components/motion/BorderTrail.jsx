import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Border Trail — animated edge highlight.
 * @see https://motion-primitives.com/docs/border-trail
 */
export function BorderTrail({
  className,
  size = 48,
  transition,
  onAnimationComplete,
  style,
}) {
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce) return null;

  return (
    <motion.div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute aspect-square rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.95),rgba(196,108,255,0.7),transparent_70%)]',
        className
      )}
      style={{
        width: size,
        offsetPath: `rect(0 auto auto 0 round ${size}px)`,
        ...style,
      }}
      animate={{ offsetDistance: ['0%', '100%'] }}
      transition={
        transition || {
          repeat: Infinity,
          duration: 5,
          ease: 'linear',
        }
      }
      onAnimationComplete={onAnimationComplete}
    />
  );
}
