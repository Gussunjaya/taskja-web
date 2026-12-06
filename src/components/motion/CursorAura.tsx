'use client';

import { useEffect, useRef, useState } from 'react';
import { motionConfig } from '@/shared/motion/config';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface CursorAuraProps {
  size?: number;
  color?: string;
  lerp?: number;
}

export function CursorAura({ size = 400, color = 'var(--primary)', lerp = motionConfig.auraLerp }: CursorAuraProps) {
  const isReducedMotion: boolean = useReducedMotion();
  const [position, setPosition] = useState({ x: -9999, y: -9999 });
  const [visible, setVisible] = useState(false);
  const targetRef = useRef({ x: -9999, y: -9999 });
  const animationRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (isReducedMotion) return;

    const handleMouseMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX, y: e.clientY };
      setVisible(true);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [isReducedMotion]);

  useEffect(() => {
    if (isReducedMotion) return;

    const animate = () => {
      setPosition((prev) => ({
        x: prev.x + (targetRef.current.x - prev.x) * lerp,
        y: prev.y + (targetRef.current.y - prev.y) * lerp,
      }));
      animationRef.current = requestAnimationFrame(animate);
    };

    animationRef.current = requestAnimationFrame(animate);
    return () => {
      if (animationRef.current) cancelAnimationFrame(animationRef.current);
    };
  }, [lerp, isReducedMotion]);

  if (isReducedMotion) return null;

  return (
    <div
      className="fixed pointer-events-none -z-10"
      style={{
        width: size,
        height: size,
        left: position.x - size / 2,
        top: position.y - size / 2,
        borderRadius: '50%',
        background: `radial-gradient(circle at center, ${color} 0%, transparent 70%)`,
        /* Same `${color}10` bug as CursorSpotlight: var() input made the whole
         * background declaration invalid. 6% opacity keeps the 0x10 alpha intent
         * while the visibility toggle stays 0 ↔ 0.06. */
        opacity: visible ? 0.06 : 0,
        transition: 'opacity 0.3s ease-out',
      }}
      aria-hidden="true"
    />
  );
}