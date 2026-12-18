import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useSpring } from 'motion/react';

const SPRING_CONFIG = { stiffness: 120, damping: 14, mass: 0.35 };

/**
 * Motion-Primitives Magnetic — soft pull toward the cursor.
 * @see https://motion-primitives.com/docs/magnetic
 */
export function Magnetic({
  children,
  intensity = 0.35,
  range = 110,
  actionArea = 'self',
  springOptions = SPRING_CONFIG,
  className,
}) {
  const [isHovered, setIsHovered] = useState(false);
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, springOptions);
  const springY = useSpring(y, springOptions);

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    const fine = window.matchMedia('(pointer: fine)');

    const calculateDistance = (e) => {
      if (!ref.current || reduce.matches || !fine.matches) {
        x.set(0);
        y.set(0);
        return;
      }
      const rect = ref.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const distanceX = e.clientX - centerX;
      const distanceY = e.clientY - centerY;
      const absoluteDistance = Math.sqrt(distanceX ** 2 + distanceY ** 2);

      if (isHovered && absoluteDistance <= range) {
        const scale = 1 - absoluteDistance / range;
        x.set(distanceX * intensity * scale);
        y.set(distanceY * intensity * scale);
      } else {
        x.set(0);
        y.set(0);
      }
    };

    document.addEventListener('mousemove', calculateDistance);
    return () => document.removeEventListener('mousemove', calculateDistance);
  }, [isHovered, intensity, range, x, y]);

  useEffect(() => {
    if (actionArea === 'parent' && ref.current?.parentElement) {
      const parent = ref.current.parentElement;
      const onEnter = () => setIsHovered(true);
      const onLeave = () => {
        setIsHovered(false);
        x.set(0);
        y.set(0);
      };
      parent.addEventListener('mouseenter', onEnter);
      parent.addEventListener('mouseleave', onLeave);
      return () => {
        parent.removeEventListener('mouseenter', onEnter);
        parent.removeEventListener('mouseleave', onLeave);
      };
    }
    if (actionArea === 'global') setIsHovered(true);
    return undefined;
  }, [actionArea, x, y]);

  return (
    <motion.div
      ref={ref}
      className={className}
      onMouseEnter={actionArea === 'self' ? () => setIsHovered(true) : undefined}
      onMouseLeave={
        actionArea === 'self'
          ? () => {
              setIsHovered(false);
              x.set(0);
              y.set(0);
            }
          : undefined
      }
      style={{ x: springX, y: springY, display: 'inline-flex' }}
    >
      {children}
    </motion.div>
  );
}
