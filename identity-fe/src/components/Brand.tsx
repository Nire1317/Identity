import { cn } from '../lib/cn';

/** The "I" monogram. Inverts with the theme (black tile in light mode, white in dark). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={cn('size-6 shrink-0', className)} aria-hidden>
      <rect width="64" height="64" rx="12" className="fill-primary" />
      <path d="M21 17h22v7h-7.5v16H43v7H21v-7h7.5V24H21v-7Z" className="fill-primary-fg" />
    </svg>
  );
}
