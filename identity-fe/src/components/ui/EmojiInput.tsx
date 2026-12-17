import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type InputHTMLAttributes,
  type RefObject,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';
import { SmilePlus } from 'lucide-react';
import { cn } from '../../lib/cn';
import { Input, Textarea } from './Inputs';

const EmojiPickerPanel = lazy(() => import('./EmojiPickerPanel'));

// Kept in step with EMOJI_PANEL_SIZE; duplicated so placing the panel never loads the picker.
const PANEL_WIDTH = 320;
const PANEL_HEIGHT = 380;
const MARGIN = 8;

type TextControl = HTMLInputElement | HTMLTextAreaElement;

/** Inserts `text` over the current selection and returns the new value and caret position. */
export function insertAt(
  value: string,
  text: string,
  selection: [number, number] | null,
): { next: string; caret: number } {
  const start = Math.min(selection?.[0] ?? value.length, value.length);
  const end = Math.min(Math.max(selection?.[1] ?? start, start), value.length);
  return { next: value.slice(0, start) + text + value.slice(end), caret: start + text.length };
}

function isDarkTheme(): boolean {
  return document.documentElement.classList.contains('dark');
}

export function EmojiButton({
  targetRef,
  value,
  onChange,
  className,
}: {
  targetRef: RefObject<TextControl | null>;
  value: string;
  onChange: (next: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selection = useRef<[number, number] | null>(null);

  const place = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect();
    if (!rect) return;
    const below = rect.bottom + 6;
    const top =
      below + PANEL_HEIGHT <= window.innerHeight - MARGIN
        ? below
        : Math.max(MARGIN, rect.top - 6 - PANEL_HEIGHT);
    const left = Math.min(
      Math.max(MARGIN, rect.right - PANEL_WIDTH),
      window.innerWidth - PANEL_WIDTH - MARGIN,
    );
    setPosition({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, place]);

  const toggle = () => {
    const element = targetRef.current;
    // Remember where the caret was: focus moves to the picker's search box while it is open.
    selection.current = element
      ? [element.selectionStart ?? value.length, element.selectionEnd ?? value.length]
      : null;
    setOpen((current) => !current);
  };

  const pick = (emoji: string) => {
    const { next, caret } = insertAt(value, emoji, selection.current);
    onChange(next);
    setOpen(false);
    requestAnimationFrame(() => {
      const element = targetRef.current;
      if (!element) return;
      element.focus();
      element.setSelectionRange(caret, caret);
    });
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label="Insert emoji"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Insert emoji"
        className={cn(
          'grid size-7 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink',
          open && 'bg-wash text-ink',
          className,
        )}
      >
        <SmilePlus className="size-4" aria-hidden />
      </button>
      {open &&
        position &&
        createPortal(
          <div
            ref={panelRef}
            role="dialog"
            aria-label="Emoji picker"
            className="fixed z-50 overflow-hidden rounded-lg shadow-xl"
            style={{ top: position.top, left: position.left, width: PANEL_WIDTH }}
          >
            <Suspense
              fallback={
                <div
                  className="grid place-items-center rounded-lg border border-line bg-surface text-xs text-muted"
                  style={{ height: PANEL_HEIGHT }}
                >
                  Loading emoji…
                </div>
              }
            >
              <EmojiPickerPanel onPick={pick} dark={isDarkTheme()} />
            </Suspense>
          </div>,
          document.body,
        )}
    </>
  );
}

type EmojiInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string;
  onValueChange: (next: string) => void;
};

/** A text input with an emoji button; emoji go in at the caret. */
export function EmojiInput({ value, onValueChange, className, ...props }: EmojiInputProps) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div className="relative min-w-0 flex-1">
      <Input
        ref={ref}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn('pr-9', className)}
        {...props}
      />
      <EmojiButton
        targetRef={ref}
        value={value}
        onChange={onValueChange}
        className="absolute right-1 top-1/2 -translate-y-1/2"
      />
    </div>
  );
}

type EmojiTextareaProps = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'onChange'> & {
  value: string;
  onValueChange: (next: string) => void;
};

export function EmojiTextarea({ value, onValueChange, className, ...props }: EmojiTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="relative">
      <Textarea
        ref={ref}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        className={cn('pr-9', className)}
        {...props}
      />
      <EmojiButton
        targetRef={ref}
        value={value}
        onChange={onValueChange}
        className="absolute right-1 top-1"
      />
    </div>
  );
}
