import type { ReactNode } from 'react';
import { cn } from '../lib/cn';

/** Serif italic accent for the second half of display headings. */
export function Accent({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "font-['Instrument_Serif',ui-serif,Georgia,serif] text-[1.08em] font-normal italic tracking-[-0.01em]",
        className,
      )}
    >
      {children}
    </span>
  );
}
