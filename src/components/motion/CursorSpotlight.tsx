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
          transform: `translate3d(${mousePos.x - radius}px, ${mousePos.y - radius}px, 0)`,
          borderRadius: '50%',
          background: `radial-gradient(circle at center, ${color} 0%, transparent 70%)`,
          opacity: 0.06,
          willChange: 'transform',
          transition: 'transform 0.1s linear',
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}