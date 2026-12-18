import { useEffect, useRef, useState } from 'react';
import { animate, motion, useMotionValue } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Infinite Slider (no extra measure dep).
 * @see https://motion-primitives.com/docs/infinite-slider
 */
export function InfiniteSlider({
  children,
  gap = 16,
  speed = 60,
  speedOnHover,
  direction = 'horizontal',
  reverse = false,
  className,
}) {
  const trackRef = useRef(null);
  const translation = useMotionValue(0);
  const [currentSpeed, setCurrentSpeed] = useState(speed);
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduce || !trackRef.current) return undefined;
    const el = trackRef.current;
    const size = direction === 'horizontal' ? el.scrollWidth / 2 : el.scrollHeight / 2;
    if (!size) return undefined;

    const from = reverse ? -size : 0;
    const to = reverse ? 0 : -size;
    const distance = Math.abs(to - from);
    const duration = Math.max(distance / currentSpeed, 0.1);

    const controls = animate(translation, [from, to], {
      ease: 'linear',
      duration,
      repeat: Infinity,
      repeatType: 'loop',
      repeatDelay: 0,
    });
    return () => controls.stop();
  }, [currentSpeed, direction, reverse, translation, children, reduce]);

  if (reduce) {
    return (
      <div className={cn('flex flex-wrap gap-3', className)} style={{ gap }}>
        {children}
      </div>
    );
  }

  return (
    <div className={cn('overflow-hidden', className)}>
      <motion.div
        ref={trackRef}
        className="flex w-max"
        style={{
          gap: `${gap}px`,
          flexDirection: direction === 'horizontal' ? 'row' : 'column',
          ...(direction === 'horizontal' ? { x: translation } : { y: translation }),
        }}
        onHoverStart={
          speedOnHover
            ? () => setCurrentSpeed(speedOnHover)
            : undefined
        }
        onHoverEnd={
          speedOnHover
            ? () => setCurrentSpeed(speed)
            : undefined
        }
      >
        {children}
        {children}
      </motion.div>
    </div>
  );
}
