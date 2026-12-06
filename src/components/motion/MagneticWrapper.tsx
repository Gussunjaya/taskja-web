'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motionConfig } from '@/shared/motion/config';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface MagneticWrapperProps {
  className?: string;
  children: React.ReactElement<{ style?: React.CSSProperties }>;
  radius?: number;
  strength?: number;
}

export function MagneticWrapper({ className = '', children, radius = motionConfig.magneticRadius, strength = 0.3 }: MagneticWrapperProps) {
  const isReducedMotion = useReducedMotion();
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const elementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion) return;

    const element = elementRef.current;
    if (!element) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = element.getBoundingClientRect();
      if (!rect) return;

      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const deltaX = e.clientX - centerX;
      const deltaY = e.clientY - centerY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      if (distance < radius) {
        const force = (1 - distance / radius) * strength;
        setOffset({
          x: deltaX * force,
          y: deltaY * force,
        });
      } else {
        setOffset({ x: 0, y: 0 });
      }
    };

    const handleMouseLeave = () => {
      setOffset({ x: 0, y: 0 });
    };

    element.addEventListener('mousemove', handleMouseMove);
    element.addEventListener('mouseleave', handleMouseLeave);

    return () => {
      element.removeEventListener('mousemove', handleMouseMove);
      element.removeEventListener('mouseleave', handleMouseLeave);
    };
  }, [radius, strength, isReducedMotion]);

  const childProps = children.props;
  const childWithProps = React.cloneElement(children, {
    style: {
      ...(childProps.style || {}),
      transform: isReducedMotion ? undefined : `translate(${offset.x}px, ${offset.y}px)`,
      transition: isReducedMotion ? undefined : 'transform 0.15s cubic-bezier(0.22, 1, 0.36, 1)',
      willChange: isReducedMotion ? undefined : 'transform',
    },
  });

  return (
    <div ref={elementRef} className={className}>
      {childWithProps}
    </div>
  );
}