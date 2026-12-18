import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useSpring, useTransform } from 'motion/react';
import { cn } from '../../lib/cn';

/**
 * Motion-Primitives Spotlight — cursor-following glow on parent.
 * @see https://motion-primitives.com/docs/spotlight
 */
export function Spotlight({
  className,
  size = 280,
  springOptions = { bounce: 0, stiffness: 220, damping: 28 },
}) {
  const containerRef = useRef(null);
  const [isHovered, setIsHovered] = useState(false);
  const [parentElement, setParentElement] = useState(null);

  const mouseX = useSpring(0, springOptions);
  const mouseY = useSpring(0, springOptions);
  const spotlightLeft = useTransform(mouseX, (v) => `${v - size / 2}px`);
  const spotlightTop = useTransform(mouseY, (v) => `${v - size / 2}px`);

  useEffect(() => {
    if (!containerRef.current) return;
    const parent = containerRef.current.parentElement;
    if (!parent) return;
    const prev = {
      position: parent.style.position,
      overflow: parent.style.overflow,
    };
    if (getComputedStyle(parent).position === 'static') {
      parent.style.position = 'relative';
    }
    parent.style.overflow = 'hidden';
    setParentElement(parent);
    return () => {
      parent.style.position = prev.position;
      parent.style.overflow = prev.overflow;
    };
  }, []);

  const handleMouseMove = useCallback(
    (event) => {
      if (!parentElement) return;
      const { left, top } = parentElement.getBoundingClientRect();
      mouseX.set(event.clientX - left);
      mouseY.set(event.clientY - top);
    },
    [mouseX, mouseY, parentElement]
  );

  useEffect(() => {
    if (!parentElement) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!window.matchMedia('(pointer: fine)').matches) return undefined;

    const onEnter = () => setIsHovered(true);
    const onLeave = () => setIsHovered(false);
    parentElement.addEventListener('mousemove', handleMouseMove);
    parentElement.addEventListener('mouseenter', onEnter);
    parentElement.addEventListener('mouseleave', onLeave);
    return () => {
      parentElement.removeEventListener('mousemove', handleMouseMove);
      parentElement.removeEventListener('mouseenter', onEnter);
      parentElement.removeEventListener('mouseleave', onLeave);
    };
  }, [parentElement, handleMouseMove]);

  return (
    <motion.div
      ref={containerRef}
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute rounded-full blur-2xl transition-opacity duration-200',
        'bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.55),rgba(196,108,255,0.35),transparent_72%)]',
        isHovered ? 'opacity-100' : 'opacity-0',
        className
      )}
      style={{
        width: size,
        height: size,
        left: spotlightLeft,
        top: spotlightTop,
      }}
    />
  );
}
