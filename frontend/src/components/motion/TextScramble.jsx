import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Motion-Primitives Text Scramble.
 * @see https://motion-primitives.com/docs/text-scramble
 */
export function TextScramble({
  children,
  duration = 0.9,
  speed = 0.035,
  characterSet = DEFAULT_CHARS,
  className,
  as: Component = 'p',
  trigger = true,
  onScrambleComplete,
  ...props
}) {
  const MotionComponent = motion.create(Component);
  const [displayText, setDisplayText] = useState(children);
  const text = String(children);

  useEffect(() => {
    if (!trigger) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setDisplayText(text);
      onScrambleComplete?.();
      return undefined;
    }

    const steps = Math.max(duration / speed, 1);
    let step = 0;
    const interval = setInterval(() => {
      let scrambled = '';
      const progress = step / steps;
      for (let i = 0; i < text.length; i += 1) {
        if (text[i] === ' ') {
          scrambled += ' ';
          continue;
        }
        scrambled +=
          progress * text.length > i
            ? text[i]
            : characterSet[Math.floor(Math.random() * characterSet.length)];
      }
      setDisplayText(scrambled);
      step += 1;
      if (step > steps) {
        clearInterval(interval);
        setDisplayText(text);
        onScrambleComplete?.();
      }
    }, speed * 1000);

    return () => clearInterval(interval);
  }, [trigger, text, duration, speed, characterSet, onScrambleComplete]);

  return (
    <MotionComponent className={className} {...props}>
      {displayText}
    </MotionComponent>
  );
}
