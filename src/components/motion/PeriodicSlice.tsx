'use client';

import { useEffect, useRef } from 'react';
import { motionConfig } from '@/shared/motion/config';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface PeriodicSliceProps {
  className?: string;
  children: React.ReactNode;
  intervalMs?: number;
}

export function PeriodicSlice({ className = '', children, intervalMs = motionConfig.sliceIntervalMs }: PeriodicSliceProps) {
  const isReducedMotion = useReducedMotion();
  const sliceRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (isReducedMotion) return;

    intervalRef.current = setInterval(() => {
      if (sliceRef.current) {
        sliceRef.current.style.animation = 'none';
        void sliceRef.current.offsetWidth;
        sliceRef.current.style.animation = `slice-shine 1.2s cubic-bezier(0.4, 0, 0.2, 1)`;
      }
    }, intervalMs);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [intervalMs, isReducedMotion]);

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {children}
      <div
        ref={sliceRef}
        className="absolute inset-0 bg-gradient-to-r from-transparent via-primary/20 to-transparent opacity-0"
        aria-hidden="true"
      />
    </div>
  );
}