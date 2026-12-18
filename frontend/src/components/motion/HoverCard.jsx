import { motion } from 'motion/react';

/**
 * Soft 3D hover lift for marketing cards (Tilt-lite on hover).
 */
export function HoverCard({ children, className, as = 'div', style, ...rest }) {
  const reduce =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduce) {
    const Tag = as;
    return (
      <Tag className={className} style={style} {...rest}>
        {children}
      </Tag>
    );
  }

  const Component = motion[as] || motion.div;

  return (
    <Component
      className={className}
      style={{ transformStyle: 'preserve-3d', ...style }}
      whileHover={{
        y: -6,
        rotateX: 3,
        rotateY: -2,
        scale: 1.015,
        transition: { type: 'spring', stiffness: 320, damping: 22 },
      }}
      whileTap={{ scale: 0.99 }}
      {...rest}
    >
      {children}
    </Component>
  );
}
