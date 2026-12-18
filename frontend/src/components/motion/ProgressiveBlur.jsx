import { motion } from 'motion/react';
import { cn } from '../../lib/cn';

const GRADIENT_ANGLES = { top: 0, right: 90, bottom: 180, left: 270 };

/**
 * Motion-Primitives Progressive Blur.
 * @see https://motion-primitives.com/docs/progressive-blur
 */
export function ProgressiveBlur({
  direction = 'bottom',
  blurLayers = 6,
  className,
  blurIntensity = 0.35,
  ...props
}) {
  const layers = Math.max(blurLayers, 2);
  const segmentSize = 1 / (layers + 1);
  const angle = GRADIENT_ANGLES[direction] ?? 180;

  return (
    <div className={cn('pointer-events-none relative', className)} aria-hidden="true">
      {Array.from({ length: layers }).map((_, index) => {
        const gradientStops = [
          index * segmentSize,
          (index + 1) * segmentSize,
          (index + 2) * segmentSize,
          (index + 3) * segmentSize,
        ].map(
          (pos, posIndex) =>
            `rgba(255, 255, 255, ${posIndex === 1 || posIndex === 2 ? 1 : 0}) ${pos * 100}%`
        );
        const gradient = `linear-gradient(${angle}deg, ${gradientStops.join(', ')})`;
        return (
          <motion.div
            key={index}
            className="absolute inset-0 rounded-[inherit]"
            style={{
              maskImage: gradient,
              WebkitMaskImage: gradient,
              backdropFilter: `blur(${index * blurIntensity}px)`,
              WebkitBackdropFilter: `blur(${index * blurIntensity}px)`,
            }}
            {...props}
          />
        );
      })}
    </div>
  );
}
