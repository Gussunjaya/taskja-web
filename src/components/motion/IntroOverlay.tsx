'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useState } from 'react';
import { motionConfig } from '@/shared/motion/config';
import { useReducedMotion, useIntroGuard } from '@/hooks/useReducedMotion';

const INTRO_KEY = 'taskja-intro-shown';

export function IntroOverlay({ onComplete }: { onComplete: () => void }) {
  const isReducedMotion = useReducedMotion();
  const { hasSeenIntro } = useIntroGuard(INTRO_KEY);
  const initialShow = !hasSeenIntro || motionConfig.forceShowIntro;
  const [showIntro, setShowIntro] = useState(initialShow);

  useEffect(() => {
    if (!initialShow) {
      onComplete();
    }
  }, [initialShow, onComplete]);

  useEffect(() => {
    if (!showIntro) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(INTRO_KEY, 'true');
      setShowIntro(false);
      onComplete();
    }, isReducedMotion ? 0 : 2500);

    return () => clearTimeout(timer);
  }, [showIntro, isReducedMotion, onComplete]);

  if (!showIntro) return null;

  return (
    <AnimatePresence mode="wait">
      <motion.div
        className="intro-overlay"
        initial={{ opacity: 1 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: isReducedMotion ? 0 : 0.4, ease: [0.22, 1, 0.36, 1] }}
        role="presentation"
        aria-hidden="true"
      >
        <motion.div
          className="intro-content"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: isReducedMotion ? 0 : 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
        >
          <motion.div
            className="intro-logo"
            initial={{ scale: 0.8, rotate: -12 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ duration: isReducedMotion ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
          >
            <svg
              className="intro-logo-slice"
              viewBox="0 0 80 80"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <rect width="80" height="80" rx="20" fill="currentColor" className="text-primary" />
            </svg>
          </motion.div>
          <motion.p className="intro-text" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: isReducedMotion ? 0 : 0.4, delay: 0.5 }}>
            Taskja
          </motion.p>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}