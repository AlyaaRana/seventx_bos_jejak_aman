import React from 'react';
import type { LucideIcon } from 'lucide-react';

export interface DecorItem {
  icon: LucideIcon;
  
  position: string;
  
  tone: string;
  motion: 'float' | 'sway';
  size?: number;
  
  delay?: number;
}

interface FloatingDecorProps {
  items: readonly DecorItem[];
}


export const FloatingDecor: React.FC<FloatingDecorProps> = ({ items }) => (
  <div aria-hidden className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden">
    {items.map(({ icon: Icon, position, tone, motion, size = 16, delay = 0 }, index) => (
      <span
        key={index}
        className={`absolute ja-${motion} ${position} ${tone}`}
        style={{ animationDelay: `${delay}ms` }}
      >
        <Icon size={size} strokeWidth={1.5} />
      </span>
    ))}
  </div>
);
