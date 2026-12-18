import { Children, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Text Loop — cycling phrases.
 * @see https://motion-primitives.com/docs/text-loop
 */
export function TextLoop({
  children,
  className,
  interval = 2.4,
  transition = { duration: 0.35 },
  variants,
  onIndexChange,
  trigger = true,
  mode = 'popLayout',
}) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const items = Children.toArray(children);

  useEffect(() => {
    if (!trigger || items.length < 2) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = setInterval(() => {
      setCurrentIndex((current) => {
        const next = (current + 1) % items.length;
        onIndexChange?.(next);
        return next;
      });
    }, interval * 1000);
    return () => clearInterval(timer);
  }, [items.length, interval, onIndexChange, trigger]);

  const motionVariants = variants || {
    initial: { y: 14, opacity: 0, filter: 'blur(6px)' },
    animate: { y: 0, opacity: 1, filter: 'blur(0px)' },
    exit: { y: -14, opacity: 0, filter: 'blur(6px)' },
  };

  return (
    <span className={cn('relative inline-grid overflow-hidden align-bottom', className)}>
      <AnimatePresence mode={mode} initial={false}>
        <motion.span
          key={currentIndex}
          className="col-start-1 row-start-1 inline-block"
          initial="initial"
          animate="animate"
          exit="exit"
          transition={transition}
          variants={motionVariants}
        >
          {items[currentIndex]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
