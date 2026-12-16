import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, Info, Loader2, XCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

export type Tone = 'neutral' | 'success' | 'warning' | 'danger';

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  const dot: Record<Tone, string> = {
    neutral: 'bg-faint',
    success: 'bg-success',
    warning: 'bg-warning',
    danger: 'bg-danger',
  };
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line px-2 py-0.5 text-2xs font-medium text-muted',
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', dot[tone])} aria-hidden />
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-md bg-wash', className)} aria-hidden />;
}

export function LoadingState({ label, className }: { label: string; className?: string }) {
  return (
    <div
      className={cn('flex items-center justify-center gap-2 py-16 text-sm text-muted', className)}
      role="status"
    >
      <Loader2 className="size-4 animate-spin" aria-hidden />
      {label}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-line-strong px-6 py-14 text-center',
        className,
      )}
    >
      {icon && <div className="text-muted">{icon}</div>}
      <div className="space-y-1">
        <p className="text-base font-medium text-ink">{title}</p>
        {description && <p className="mx-auto max-w-sm text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

const ALERT_TONES: Record<Tone, { icon: typeof Info; className: string; iconClass: string }> = {
  neutral: { icon: Info, className: 'border-line bg-subtle', iconClass: 'text-muted' },
  success: {
    icon: CheckCircle2,
    className: 'border-success/30 bg-success/5',
    iconClass: 'text-success',
  },
  warning: {
    icon: AlertTriangle,
    className: 'border-warning/30 bg-warning/5',
    iconClass: 'text-warning',
  },
  danger: { icon: XCircle, className: 'border-danger/30 bg-danger/5', iconClass: 'text-danger' },
};

/** Inline status message. Colour is reserved for real states (success, warning, error). */
export function Alert({
  tone = 'neutral',
  title,
  children,
  action,
  className,
  icon,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
  icon?: ReactNode;
}) {
  const config = ALERT_TONES[tone];
  const Icon = config.icon;
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-lg border px-3.5 py-3',
        config.className,
        className,
      )}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <span className={cn('mt-0.5 shrink-0', config.iconClass)} aria-hidden>
        {icon ?? <Icon className="size-4" />}
      </span>
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-medium text-ink">{title}</p>}
        {children && <div className={cn('text-muted', title && 'mt-0.5')}>{children}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
