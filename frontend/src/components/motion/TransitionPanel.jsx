import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Transition Panel.
 * @see https://motion-primitives.com/docs/transition-panel
 */
export function TransitionPanel({
  children,
  className,
  transition = { type: 'spring', stiffness: 280, damping: 28 },
  activeIndex,
  variants = {
    enter: { opacity: 0, y: 18, rotateX: -18, filter: 'blur(8px)' },
    center: { opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' },
    exit: { opacity: 0, y: -14, rotateX: 12, filter: 'blur(8px)' },
  },
  ...motionProps
}) {
  const items = Array.isArray(children) ? children : [children];

  return (
    <div className={cn('relative', className)} style={{ perspective: 900 }}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={activeIndex}
          className="w-full"
          variants={variants}
          transition={transition}
          initial="enter"
          animate="center"
          exit="exit"
          style={{ transformStyle: 'preserve-3d' }}
          {...motionProps}
        >
          {items[activeIndex]}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
