import { AnimatePresence, motion } from 'motion/react';
import brand from '../../config/brand';

/**
 * Boot loader — animated Pexbit logo + soft purple pulse.
 */
export default function MarketingLoader({ active }) {
  return (
    <AnimatePresence>
      {active ? (
        <motion.div
          className="mkt-loader mkt-loader--logo"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            filter: 'blur(12px)',
            transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          aria-hidden={!active}
          aria-busy={active}
          role="status"
        >
          <motion.div
            className="mkt-loader__logo-wrap"
            initial={{ opacity: 0, scale: 0.82, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 20 }}
          >
            <motion.span
              className="mkt-loader__logo-ring"
              aria-hidden="true"
              animate={{ scale: [1, 1.12, 1], opacity: [0.45, 0.15, 0.45] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.img
              src={brand.logo.light}
              alt={brand.name}
              className="mkt-loader__logo-img"
              width={180}
              height={48}
              decoding="async"
              animate={{ y: [0, -4, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          <motion.p
            className="mkt-loader__sub"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
          >
            Opening your sales desk…
          </motion.p>

          <div className="mkt-loader__track" aria-hidden="true">
            <motion.span
              className="mkt-loader__fill"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.25, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
