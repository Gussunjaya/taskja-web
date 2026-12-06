'use client';

import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface CursorSpotlightProps {
  className?: string;
  children: React.ReactNode;
  radius?: number;
  color?: string;
}

export function CursorSpotlight({ className = '', children, radius = 300, color = 'var(--primary)' }: CursorSpotlightProps) {
  const isReducedMotion = useReducedMotion();
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isReducedMotion) return;

    const container = containerRef.current;
    if (!container) return;

    const handleMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect) {
        setMousePos({
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
        });
      }
    };

    container.addEventListener('mousemove', handleMouseMove);
    return () => container.removeEventListener('mousemove', handleMouseMove);
  }, [isReducedMotion]);

  if (isReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    /*
     * `isolate` keeps the negative-z glow inside this box so it paints above the
     * parent's background but behind the children — an absolutely positioned glow
     * would otherwise sit on top of the text it is meant to light up. No
     * `overflow-hidden`: the host clips instead, so a tilted child can use the
     * surrounding padding instead of being shaved off at the content edge.
     */
    <div ref={containerRef} className={`relative isolate ${className}`}>
      <div
        className="absolute pointer-events-none"
        style={{
          zIndex: -1,
          width: radius * 2,
          height: radius * 2,
          left: mousePos.x - radius,
          top: mousePos.y - radius,
          borderRadius: '50%',
          /*
           * `${color}10` only works for hex inputs — with the default
           * `var(--primary)` the substitution is invalid CSS and the whole
           * declaration is dropped, so the glow never painted. A 6% div opacity
           * reproduces the intended 0x10 alpha for any color value.
           */
          background: `radial-gradient(circle at center, ${color} 0%, transparent 70%)`,
          opacity: 0.06,
          transition: 'left 0.1s ease-out, top 0.1s ease-out',
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}