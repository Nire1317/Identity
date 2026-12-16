import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  type AnchorHTMLAttributes,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';

const MenuContext = createContext<{ close: () => void } | null>(null);

const ITEM_SELECTOR = '[role^="menuitem"]:not([aria-disabled="true"])';

/**
 * A small accessible dropdown: click or Enter opens it, arrow keys move between items,
 * Escape or an outside click closes it and focus returns to the trigger.
 */
export function Menu({
  label,
  trigger,
  triggerClassName,
  align = 'end',
  width = 'w-56',
  children,
}: {
  /** Accessible name for the trigger button. */
  label: string;
  trigger: ReactNode;
  triggerClassName?: string;
  align?: 'start' | 'end';
  width?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const close = useCallback((restoreFocus = true) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener('mousedown', onPointer);
    // Focus the first item once the menu is painted.
    const frame = window.requestAnimationFrame(() => {
      listRef.current?.querySelector<HTMLElement>(ITEM_SELECTOR)?.focus();
    });
    return () => {
      document.removeEventListener('mousedown', onPointer);
      window.cancelAnimationFrame(frame);
    };
  }, [open, close]);

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') {
      close(false);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>(ITEM_SELECTOR) ?? []);
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLElement);
    const next =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? items.length - 1
          : event.key === 'ArrowDown'
            ? (index + 1) % items.length
            : (index - 1 + items.length) % items.length;
    items[next]?.focus();
  };

  return (
    <div className="relative" ref={containerRef} onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <MenuContext.Provider value={{ close }}>
          <div
            ref={listRef}
            id={menuId}
            role="menu"
            aria-label={label}
            className={cn(
              'absolute top-full z-40 mt-1.5 overflow-hidden rounded-lg border border-line bg-surface py-1 shadow-overlay animate-fade-in',
              align === 'end' ? 'right-0' : 'left-0',
              width,
            )}
          >
            {children}
          </div>
        </MenuContext.Provider>
      )}
    </div>
  );
}

const itemClass =
  'flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm text-ink outline-none transition-colors hover:bg-wash focus-visible:bg-wash focus-visible:outline-none';

export function MenuItem({
  onSelect,
  icon,
  children,
  tone = 'default',
  checked,
  disabled,
}: {
  onSelect: () => void;
  icon?: ReactNode;
  children: ReactNode;
  tone?: 'default' | 'danger';
  /** Renders as a radio item with a check mark when defined. */
  checked?: boolean;
  disabled?: boolean;
}) {
  const menu = useContext(MenuContext);
  return (
    <button
      type="button"
      role={checked === undefined ? 'menuitem' : 'menuitemradio'}
      aria-checked={checked}
      aria-disabled={disabled || undefined}
      tabIndex={-1}
      onClick={() => {
        if (disabled) return;
        menu?.close();
        onSelect();
      }}
      className={cn(itemClass, tone === 'danger' && 'text-danger', disabled && 'opacity-40')}
    >
      {icon && (
        <span className={cn('shrink-0', tone === 'danger' ? '' : 'text-muted')}>{icon}</span>
      )}
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {checked && <Check className="size-3.5 shrink-0" aria-hidden />}
    </button>
  );
}

export function MenuLink({
  icon,
  children,
  className,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { icon?: ReactNode }) {
  const menu = useContext(MenuContext);
  return (
    <a
      role="menuitem"
      tabIndex={-1}
      className={cn(itemClass, className)}
      onClick={() => menu?.close()}
      {...props}
    >
      {icon && <span className="shrink-0 text-muted">{icon}</span>}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </a>
  );
}

export function MenuSeparator() {
  return <div role="separator" className="my-1 h-px bg-line" />;
}

export function MenuHeader({ children }: { children: ReactNode }) {
  return <div className="px-3 py-2">{children}</div>;
}
