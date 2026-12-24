import { AnimatePresence, motion } from 'motion/react';
import LottieLoader from '../LottieLoader';

/**
 * Boot loader for every marketing page. Uses the same animation as the dashboard.
 */
export default function MarketingLoader({ active }) {
  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          className="mkt-loader mkt-loader--crm"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            filter: 'blur(12px)',
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          aria-hidden={!active}
          aria-busy={active}
          role="status"
          aria-label="Loading"
        >
          <LottieLoader />
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
