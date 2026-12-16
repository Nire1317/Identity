import { useMemo, useState, type KeyboardEvent } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { MAX_SECTIONS, type SectionType } from '@profileforge/shared';
import { sectionList } from '@profileforge/component-library';
import { sectionIcon } from '../../lib/icons';
import { Button } from '../../components/ui/Button';

/**
 * "Add section" control: a button that expands into a searchable list of section types.
 * Escape closes it; Enter adds the only match.
 */
export function SectionPalette({
  onAdd,
  sectionCount,
}: {
  onAdd: (type: SectionType) => void;
  sectionCount: number;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const full = sectionCount >= MAX_SECTIONS;

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return sectionList;
    return sectionList.filter(
      (definition) =>
        definition.meta.name.toLowerCase().includes(needle) ||
        definition.meta.description.toLowerCase().includes(needle),
    );
  }, [query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  const add = (type: SectionType) => {
    onAdd(type);
    close();
  };

  const onSearchKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' && matches.length === 1 && !full) {
      event.preventDefault();
      add(matches[0]!.meta.type);
    }
  };

  if (!open) {
    return (
      <div className="space-y-1.5">
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          icon={<Plus className="size-4" />}
          disabled={full}
          onClick={() => setOpen(true)}
          aria-expanded={false}
        >
          Add section
        </Button>
        <div className="flex items-center gap-2 px-1">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-wash" aria-hidden>
            <div
              className="h-full rounded-full bg-ink/40 transition-[width] duration-500 ease-out"
              style={{ width: `${Math.min(sectionCount / MAX_SECTIONS, 1) * 100}%` }}
            />
          </div>
          <p className="shrink-0 text-2xs tabular-nums text-faint">
            {full ? `Limit of ${MAX_SECTIONS} reached` : `${sectionCount} / ${MAX_SECTIONS}`}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="pf-rise space-y-1.5" style={{ animationDuration: '320ms' }}>
      <div className="flex items-center justify-between px-1">
        <h3 className="pf-label">Add a section</h3>
        <button
          type="button"
          onClick={close}
          className="grid size-6 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink"
          aria-label="Close section list"
        >
          <X className="size-3.5" />
        </button>
      </div>
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-faint"
          aria-hidden
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={onSearchKey}
          placeholder="Search sections"
          aria-label="Search section types"
          className="pf-input h-8 pl-8 text-sm"
          autoFocus
        />
      </div>
      <ul className="pf-scroll pf-stagger max-h-72 space-y-0.5 overflow-y-auto">
        {matches.map((definition) => {
          const Icon = sectionIcon(definition.meta.icon);
          return (
            <li key={definition.meta.type}>
              <button
                type="button"
                disabled={full}
                onClick={() => add(definition.meta.type)}
                className="group flex w-full items-start gap-2.5 rounded-md px-2 py-2 text-left transition-colors hover:bg-wash disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="grid size-7 shrink-0 place-items-center rounded-md border border-line text-muted transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-canvas">
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-ink">{definition.meta.name}</span>
                  <span className="block text-xs text-muted">{definition.meta.description}</span>
                </span>
              </button>
            </li>
          );
        })}
        {matches.length === 0 && (
          <li className="px-2 py-4 text-center text-xs text-muted">
            No section matches “{query}”.
          </li>
        )}
      </ul>
    </div>
  );
}
