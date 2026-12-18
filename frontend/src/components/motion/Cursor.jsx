import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useSpring,
} from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Cursor — portals to body so parent transform/overflow
 * cannot clip or re-root `position: fixed`.
 * @see https://motion-primitives.com/docs/cursor
 */
export function Cursor({
  children,
  className,
  springConfig = { stiffness: 500, damping: 28, mass: 0.5 },
  attachToParent = false,
  variants,
  transition,
  onPositionChange,
}) {
  const anchorRef = useRef(null);
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const [isVisible, setIsVisible] = useState(!attachToParent);
  const [mounted, setMounted] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    setMounted(true);
    const fine = window.matchMedia('(pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setEnabled(fine.matches && !reduce.matches);
    sync();
    fine.addEventListener('change', sync);
    reduce.addEventListener('change', sync);
    return () => {
      fine.removeEventListener('change', sync);
      reduce.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    if (!attachToParent) document.body.style.cursor = 'none';

    const updatePosition = (e) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      onPositionChange?.(e.clientX, e.clientY);
    };

    // Seed so first paint isn't at 0,0
    cursorX.set(window.innerWidth / 2);
    cursorY.set(window.innerHeight / 2);

    document.addEventListener('mousemove', updatePosition);
    return () => {
      document.removeEventListener('mousemove', updatePosition);
      if (!attachToParent) document.body.style.cursor = '';
    };
  }, [attachToParent, cursorX, cursorY, onPositionChange, enabled]);

  const cursorXSpring = useSpring(cursorX, springConfig);
  const cursorYSpring = useSpring(cursorY, springConfig);

  useEffect(() => {
    if (!attachToParent || !enabled) return undefined;

    const parent = anchorRef.current?.parentElement;
    if (!parent) return undefined;

    const onEnter = () => {
      parent.style.cursor = 'none';
      setIsVisible(true);
    };
    const onLeave = () => {
      parent.style.cursor = '';
      setIsVisible(false);
    };

    parent.addEventListener('mouseenter', onEnter);
    parent.addEventListener('mouseleave', onLeave);
    return () => {
      parent.removeEventListener('mouseenter', onEnter);
      parent.removeEventListener('mouseleave', onLeave);
      parent.style.cursor = '';
    };
  }, [attachToParent, enabled, mounted]);

  if (!enabled) {
    return <span ref={anchorRef} className="mkt-cursor-anchor" aria-hidden="true" />;
  }

  const cursorNode = (
    <motion.div
      className={cn('mkt-cursor', className)}
      style={{
        x: cursorXSpring,
        y: cursorYSpring,
        translateX: '-50%',
        translateY: '-50%',
      }}
      aria-hidden="true"
    >
      <AnimatePresence mode="sync">
        {isVisible ? (
          <motion.div
            key="cursor-content"
            initial="initial"
            animate="animate"
            exit="exit"
            variants={variants}
            transition={transition}
          >
            {children}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </motion.div>
  );

  return (
    <>
      <span ref={anchorRef} className="mkt-cursor-anchor" aria-hidden="true" />
      {mounted ? createPortal(cursorNode, document.body) : null}
    </>
  );
}
