'use client';

import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface PageTransitionProps {
  children: React.ReactNode;
}

export function PageTransition({ children }: PageTransitionProps) {
  const location = useLocation();
  const isReducedMotion = useReducedMotion();

  if (isReducedMotion) {
    return <div className="page-transition">{children}</div>;
  }

  // Enter-only transition: AnimatePresence mode="wait" cannot freeze the
  // exiting page here because <Outlet/> reads the live router context, so
  // the old page swapped content mid-exit, remounted, and blanked on the
  // first navigation to each route. Keying by pathname replays the enter
  // animation per route with no exit gap.
  return (
    <motion.div
      key={location.pathname}
      className="page-transition"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}