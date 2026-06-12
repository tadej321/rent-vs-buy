'use client';

import { AnimatePresence, motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface AnimatedCollapseProps {
  open: boolean;
  children: ReactNode;
  className?: string;
}

// Height-auto open/close. When closed the content is unmounted (after the exit
// animation) so it contributes no layout box — no leftover flex/grid gap.
export function AnimatedCollapse({ open, children, className }: AnimatedCollapseProps) {
  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          key="content"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: 'easeInOut' }}
          style={{ overflow: 'hidden' }}
          className={className}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
