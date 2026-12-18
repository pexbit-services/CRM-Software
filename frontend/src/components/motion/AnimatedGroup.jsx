import React, { useMemo } from 'react';
import { motion } from 'motion/react';

const defaultContainer = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

const defaultItem = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
};

const presets = {
  fade: {},
  slide: { hidden: { y: 18 }, visible: { y: 0 } },
  scale: { hidden: { scale: 0.92 }, visible: { scale: 1 } },
  blur: { hidden: { filter: 'blur(6px)' }, visible: { filter: 'blur(0px)' } },
  'blur-slide': {
    hidden: { filter: 'blur(6px)', y: 18 },
    visible: { filter: 'blur(0px)', y: 0 },
  },
  zoom: {
    hidden: { scale: 0.86 },
    visible: { scale: 1, transition: { type: 'spring', stiffness: 280, damping: 22 } },
  },
  flip: {
    hidden: { rotateX: -70, opacity: 0 },
    visible: {
      rotateX: 0,
      opacity: 1,
      transition: { type: 'spring', stiffness: 260, damping: 22 },
    },
  },
  bounce: {
    hidden: { y: 28 },
    visible: { y: 0, transition: { type: 'spring', stiffness: 380, damping: 14 } },
  },
};

function withDefaults(extra = {}) {
  return {
    hidden: { ...defaultItem.hidden, ...extra.hidden },
    visible: { ...defaultItem.visible, ...extra.visible },
  };
}

/**
 * Motion-Primitives Animated Group — staggered children.
 * @see https://motion-primitives.com/docs/animated-group
 */
export function AnimatedGroup({
  children,
  className,
  variants,
  preset = 'blur-slide',
  as = 'div',
  asChild = 'div',
  style,
}) {
  const containerVariants = variants?.container || defaultContainer;
  const itemVariants = variants?.item || withDefaults(presets[preset] || presets['blur-slide']);

  const MotionComponent = useMemo(() => motion.create(as), [as]);
  const MotionChild = useMemo(() => motion.create(asChild), [asChild]);

  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce) {
    const Tag = as;
    return (
      <Tag className={className} style={style}>
        {children}
      </Tag>
    );
  }

  return (
    <MotionComponent
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '0px 0px -8% 0px', amount: 0.1 }}
      variants={containerVariants}
      className={className}
      style={style}
    >
      {React.Children.map(children, (child, index) => (
        <MotionChild key={child?.key ?? index} variants={itemVariants}>
          {child}
        </MotionChild>
      ))}
    </MotionComponent>
  );
}
