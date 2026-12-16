import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ElementType,
  type ReactNode,
  type RefObject,
} from 'react';
import { cn } from '../../lib/cn';

type Listener = (visible: boolean) => void;

/* One observer shared by every element that reveals itself on scroll. */
let observer: IntersectionObserver | null = null;
const listeners = new WeakMap<Element, Listener>();

function sharedObserver(): IntersectionObserver | null {
  if (typeof IntersectionObserver === 'undefined') return null;
  observer ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) listeners.get(entry.target)?.(entry.isIntersecting);
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  return observer;
}

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  );
}

/**
 * Tracks whether an element is on screen. With `once`, it stays true after the first time.
 * Without IntersectionObserver (tests, very old browsers) the element counts as visible.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { once = false }: { once?: boolean } = {},
): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    const io = sharedObserver();
    if (!element || !io) {
      setInView(true);
      return;
    }
    listeners.set(element, (visible) => {
      setInView(visible);
      if (visible && once) {
        io.unobserve(element);
        listeners.delete(element);
      }
    });
    io.observe(element);
    return () => {
      io.unobserve(element);
      listeners.delete(element);
    };
  }, [ref, once]);

  return inView;
}

/**
 * Fades and lifts its content into place the first time it scrolls into view. `delay`
 * staggers siblings. Content is shown immediately when reduced motion is preferred.
 */
export function Reveal({
  as: Tag = 'div',
  delay = 0,
  className,
  style,
  children,
}: {
  as?: ElementType;
  delay?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  const shown = useInView(ref, { once: true });

  return (
    <Tag
      ref={ref}
      className={cn('pf-reveal', className)}
      data-shown={shown || undefined}
      style={{ ...style, '--pf-delay': `${delay}ms` } as CSSProperties}
    >
      {children}
    </Tag>
  );
}
