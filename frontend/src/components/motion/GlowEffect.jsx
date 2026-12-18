import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

const BLUR = {
  softest: 'blur-sm',
  soft: 'blur',
  medium: 'blur-md',
  strong: 'blur-lg',
  stronger: 'blur-xl',
  strongest: 'blur-2xl',
  none: 'blur-none',
};

/**
 * Motion-Primitives Glow Effect — animated brand glow behind a card.
 * @see https://motion-primitives.com/docs/glow-effect
 */
export function GlowEffect({
  className,
  style,
  colors = ['#a100ff', '#c44dff', '#7a00c2', '#ff4fa3'],
  mode = 'rotate',
  blur = 'strong',
  transition,
  scale = 1,
  duration = 6,
}) {
  const baseTransition = {
    repeat: Infinity,
    duration,
    ease: 'linear',
  };

  const animations = {
    rotate: {
      background: [
        `conic-gradient(from 0deg at 50% 50%, ${colors.join(', ')})`,
        `conic-gradient(from 360deg at 50% 50%, ${colors.join(', ')})`,
      ],
      transition: { ...(transition ?? baseTransition) },
    },
    pulse: {
      background: colors.map(
        (color) => `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.08 * scale, 1 * scale],
      opacity: [0.45, 0.8, 0.45],
      transition: {
        ...(transition ?? { ...baseTransition, repeatType: 'mirror' }),
      },
    },
    static: {
      background: `linear-gradient(135deg, ${colors.join(', ')})`,
    },
  };

  const blurClass = typeof blur === 'number' ? `blur-[${blur}px]` : BLUR[blur] || BLUR.medium;

  return (
    <motion.div
      aria-hidden="true"
      style={{
        ...style,
        '--scale': scale,
        willChange: 'transform',
        backfaceVisibility: 'hidden',
      }}
      animate={animations[mode] || animations.rotate}
      className={cn(
        'pointer-events-none absolute inset-0 h-full w-full scale-[var(--scale)] transform-gpu',
        blurClass,
        className
      )}
    />
  );
}
