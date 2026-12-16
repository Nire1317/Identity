import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'xl' | 'icon' | 'icon-sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-fg hover:bg-primary/85 disabled:opacity-40',
  secondary:
    'border border-line bg-surface text-ink hover:border-line-strong hover:bg-wash disabled:opacity-50',
  ghost: 'text-muted hover:bg-wash hover:text-ink disabled:opacity-40',
  danger: 'bg-danger text-white hover:bg-danger/90 disabled:opacity-50 dark:text-[#111111]',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-2.5 text-sm',
  md: 'h-9 gap-2 px-3.5 text-sm',
  lg: 'h-10 gap-2 px-4 text-base',
  xl: 'h-12 gap-2 px-6 text-base',
  icon: 'size-9',
  'icon-sm': 'size-8',
};

/** Class names for anything that should look like a button (links included). */
export function buttonStyles({
  variant = 'secondary',
  size = 'md',
  pill = false,
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  pill?: boolean;
  className?: string;
} = {}): string {
  return cn(
    'inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap font-medium',
    pill ? 'rounded-full' : 'rounded-md',
    'transition-colors duration-100 disabled:cursor-not-allowed',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  icon?: ReactNode;
  /** Fully rounded shape, used in the landing hero. */
  pill?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant = 'secondary',
    size = 'md',
    loading = false,
    icon,
    pill,
    children,
    disabled,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonStyles({ variant, size, pill, className })}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  );
});

interface LinkButtonBase {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  pill?: boolean;
}

/** An in-app link styled as a button — avoids nesting a <button> inside an <a>. */
export function LinkButton({
  variant,
  size,
  icon,
  pill,
  className,
  children,
  ...props
}: LinkProps & LinkButtonBase) {
  return (
    <Link className={buttonStyles({ variant, size, pill, className })} {...props}>
      {icon}
      {children}
    </Link>
  );
}

/** An external link styled as a button. Opens in a new tab unless `href` is same-origin API. */
export function AnchorButton({
  variant,
  size,
  icon,
  pill,
  className,
  children,
  external = true,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & LinkButtonBase & { external?: boolean }) {
  return (
    <a
      className={buttonStyles({ variant, size, pill, className })}
      {...(external ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
      {...props}
    >
      {icon}
      {children}
    </a>
  );
}
