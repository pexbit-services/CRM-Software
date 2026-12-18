import React, { createContext, useContext, useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { cn } from '../../lib/cn';

const DisclosureContext = createContext(null);

function useDisclosure() {
  const ctx = useContext(DisclosureContext);
  if (!ctx) throw new Error('Disclosure parts must be used inside <Disclosure>');
  return ctx;
}

/**
 * Motion-Primitives Disclosure — animated expand/collapse.
 * @see https://motion-primitives.com/docs/disclosure
 */
export function Disclosure({
  open: openProp = false,
  onOpenChange,
  children,
  className,
  variants,
}) {
  const [open, setOpen] = useState(openProp);

  useEffect(() => {
    setOpen(openProp);
  }, [openProp]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    onOpenChange?.(next);
  };

  const kids = React.Children.toArray(children);

  return (
    <DisclosureContext.Provider value={{ open, toggle, variants }}>
      <div className={className}>{kids}</div>
    </DisclosureContext.Provider>
  );
}

export function DisclosureTrigger({ children, className }) {
  const { toggle, open } = useDisclosure();

  return (
    <>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement(child)) return child;
        return React.cloneElement(child, {
          onClick: (e) => {
            child.props.onClick?.(e);
            toggle();
          },
          role: child.props.role || 'button',
          'aria-expanded': open,
          className: cn(className, child.props.className),
        });
      })}
    </>
  );
}

export function DisclosureContent({ children, className }) {
  const { open, variants } = useDisclosure();
  const uniqueId = useId();

  const combined = {
    expanded: { height: 'auto', opacity: 1, ...variants?.expanded },
    collapsed: { height: 0, opacity: 0, ...variants?.collapsed },
  };

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          id={uniqueId}
          className={cn('overflow-hidden', className)}
          initial="collapsed"
          animate="expanded"
          exit="collapsed"
          variants={combined}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
