'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motionConfig } from '@/shared/motion/config';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface TiltCardProps {
  className?: string;
  children: React.ReactNode;
  maxTilt?: number;
  scale?: number;
}

export function TiltCard({ className = '', children, maxTilt = motionConfig.tiltMax, scale = 1.02 }: TiltCardProps) {
  const isReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion) return;

    const card = cardRef.current;
    if (!card) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      if (!rect) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = (e.clientX - centerX) / (rect.width / 2);
      const deltaY = (e.clientY - centerY) / (rect.height / 2);

      setTilt({
        x: -deltaY * maxTilt,
        y: deltaX * maxTilt,
      });
    };

    const handleMouseLeave = () => {
      setTilt({ x: 0, y: 0 });
    };

    card.addEventListener('mousemove', handleMouseMove);
    card.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      card.removeEventListener('mousemove', handleMouseMove);
      card.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [maxTilt, isReducedMotion]);

  const transform = isReducedMotion
    ? undefined
    : `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale(${scale})`;

  return (
    <div
      ref={cardRef}
      className={`tilt-card ${className}`}
      style={{
        transform,
        transition: isReducedMotion ? 'none' : 'transform 0.1s ease-out',
        willChange: isReducedMotion ? 'auto' : 'transform',
        transformStyle: 'preserve-3d',
      }}
    >
      {children}
    </div>
  );
}