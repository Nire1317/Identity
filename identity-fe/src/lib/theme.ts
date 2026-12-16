import { useCallback, useEffect, useSyncExternalStore } from 'react';

/** The user's choice. `system` follows the operating system. */
export type ThemePreference = 'light' | 'dark' | 'system';
/** What is actually painted. */
export type ResolvedTheme = 'light' | 'dark';

/**
 * Keep these in sync with the inline script in index.html, which applies the theme before
 * the first paint so the page never flashes the wrong colours.
 */
export const THEME_STORAGE_KEY = 'identity.theme';
const LEGACY_STORAGE_KEY = 'profileforge.color-scheme';
const DEFAULT_PREFERENCE: ThemePreference = 'light';
const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#ffffff', dark: '#111111' };
const DARK_QUERY = '(prefers-color-scheme: dark)';

function isPreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

export function readStoredPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isPreference(stored)) return stored;
    const legacy = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy === 'light' || legacy === 'dark') return legacy;
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); fall through to the default.
  }
  return DEFAULT_PREFERENCE;
}

function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.(DARK_QUERY).matches);
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === 'system') return systemPrefersDark() ? 'dark' : 'light';
  return preference;
}

function applyTheme(resolved: ResolvedTheme): void {
  const root = document.documentElement;
  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('light', resolved === 'light');
  root.style.colorScheme = resolved;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[resolved]);
}

/* A tiny external store so every component that reads the theme stays in sync. */

let preference: ThemePreference =
  typeof window === 'undefined' ? DEFAULT_PREFERENCE : readStoredPreference();
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setThemePreference(next: ThemePreference): void {
  preference = next;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
    window.localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    // Not persisted, but still applied for this visit.
  }
  applyTheme(resolveTheme(next));
  emit();
}

/** App chrome theme. Independent from the README theme stored inside a project. */
export function useTheme(): {
  preference: ThemePreference;
  resolved: ResolvedTheme;
  setPreference: (next: ThemePreference) => void;
} {
  const current = useSyncExternalStore(
    subscribe,
    () => preference,
    () => DEFAULT_PREFERENCE,
  );
  const resolved = useSyncExternalStore(
    subscribe,
    () => resolveTheme(preference),
    () => 'light' as const,
  );

  // While following the system, repaint when the OS appearance changes.
  useEffect(() => {
    if (current !== 'system' || !window.matchMedia) return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => {
      applyTheme(resolveTheme('system'));
      emit();
    };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [current]);

  const setPreference = useCallback((next: ThemePreference) => setThemePreference(next), []);

  return { preference: current, resolved, setPreference };
}
