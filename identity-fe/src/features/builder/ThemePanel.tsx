import type { Theme } from '@profileforge/shared';
import { Check } from 'lucide-react';
import { cn } from '../../lib/cn';

export interface ThemePreset {
  id: string;
  name: string;
  theme: Theme;
}

const midnight: Theme = {
  mode: 'dark',
  accent: '#6366F1',
  accentSecondary: '#22D3EE',
  background: '#0B1120',
  surface: '#111827',
  text: '#E5E7EB',
  muted: '#94A3B8',
  font: 'sans',
};

const terminal: Theme = {
  mode: 'dark',
  accent: '#34D399',
  accentSecondary: '#A3E635',
  background: '#050807',
  surface: '#0B1210',
  text: '#D1FAE5',
  muted: '#6B8F80',
  font: 'mono',
};

const paper: Theme = {
  mode: 'light',
  accent: '#B45309',
  accentSecondary: '#0F766E',
  background: '#FFFDF7',
  surface: '#F7F3E8',
  text: '#1C1917',
  muted: '#6B6257',
  font: 'serif',
};

const ocean: Theme = {
  mode: 'light',
  accent: '#0E7490',
  accentSecondary: '#2563EB',
  background: '#F8FAFC',
  surface: '#EEF4FB',
  text: '#0F172A',
  muted: '#4B5C72',
  font: 'sans',
};

export const THEME_PRESETS: ThemePreset[] = [
  { id: 'midnight', name: 'Midnight', theme: midnight },
  { id: 'paper', name: 'Paper', theme: paper },
  { id: 'terminal', name: 'Terminal', theme: terminal },
  { id: 'ocean', name: 'Ocean', theme: ocean },
];

/**
 * README colour presets. The swatches show the colours that end up in the generated
 * images, so they are the one place in the editor chrome that is not monochrome.
 */
export function ThemePresetGrid({
  activePresetId,
  onApply,
}: {
  activePresetId: string | null;
  onApply: (preset: ThemePreset) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {THEME_PRESETS.map((preset) => {
        const active = preset.id === activePresetId;
        const { theme } = preset;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApply(preset)}
            aria-pressed={active}
            className={cn(
              'flex items-center gap-2.5 rounded-md border p-2 text-left transition-colors',
              active ? 'border-ink' : 'border-line hover:border-line-strong hover:bg-subtle',
            )}
          >
            <span
              className="flex size-8 shrink-0 items-end gap-0.5 overflow-hidden rounded border border-line p-1"
              style={{ background: theme.background }}
              aria-hidden
            >
              <span className="h-full w-1.5 rounded-sm" style={{ background: theme.accent }} />
              <span
                className="h-2/3 w-1.5 rounded-sm"
                style={{ background: theme.accentSecondary }}
              />
              <span className="h-1/3 w-1.5 rounded-sm" style={{ background: theme.text }} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-ink">{preset.name}</span>
              <span className="block text-2xs capitalize text-muted">
                {theme.mode} · {theme.font}
              </span>
            </span>
            {active && <Check className="size-3.5 shrink-0 text-ink" aria-hidden />}
          </button>
        );
      })}
    </div>
  );
}

function matchPreset(theme: Theme): string | null {
  const preset = THEME_PRESETS.find(
    (entry) =>
      entry.theme.mode === theme.mode &&
      entry.theme.accent.toLowerCase() === theme.accent.toLowerCase() &&
      entry.theme.accentSecondary.toLowerCase() === theme.accentSecondary.toLowerCase(),
  );
  return preset?.id ?? null;
}

export { matchPreset, midnight as DEFAULT_THEME_PRESET };
