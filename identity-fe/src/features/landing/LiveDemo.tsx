import { useMemo, useState } from 'react';
import { BookOpen, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { getSectionDefinition, officialTemplates } from '@profileforge/component-library';
import type { ProjectConfig } from '@profileforge/shared';
import { generatePreview, SAMPLE_GITHUB_USERNAME } from '../../lib/preview';
import { sectionIcon } from '../../lib/icons';
import { cn } from '../../lib/cn';
import { MarkdownView } from '../../components/MarkdownView';
import { LinkButton } from '../../components/ui/Button';

type View = 'preview' | 'markdown';

/**
 * A working slice of the builder: pick a template, hide or show its sections and watch the
 * README re-render through the real engine. Nothing is saved; no account is needed.
 */
export function LiveDemo() {
  const [slug, setSlug] = useState(officialTemplates[0]?.slug ?? '');
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [view, setView] = useState<View>('preview');

  const template = officialTemplates.find((entry) => entry.slug === slug) ?? officialTemplates[0];

  const config: ProjectConfig | null = useMemo(() => {
    if (!template) return null;
    return {
      ...template.config,
      sections: template.config.sections.map((section) =>
        hidden.has(section.id) ? { ...section, visible: false } : section,
      ),
    };
  }, [template, hidden]);

  const markdown = useMemo(
    () => generatePreview(config, SAMPLE_GITHUB_USERNAME).markdown,
    [config],
  );

  if (!template || !config) return null;

  const selectTemplate = (next: string) => {
    setSlug(next);
    setHidden(new Set());
  };

  const toggle = (id: string) => {
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const visibleCount = config.sections.filter((section) => section.visible).length;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex items-center gap-2 border-b border-line px-2 py-2">
        <div
          role="tablist"
          aria-label="Example profiles"
          className="pf-scroll flex min-w-0 flex-1 gap-1 overflow-x-auto"
        >
          {officialTemplates.map((entry) => {
            const active = entry.slug === template.slug;
            return (
              <button
                key={entry.slug}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls="live-demo-panel"
                onClick={() => selectTemplate(entry.slug)}
                className={cn(
                  'shrink-0 rounded-md px-3 py-1.5 text-sm transition-colors',
                  active ? 'bg-wash font-medium text-ink' : 'text-muted hover:text-ink',
                )}
              >
                {entry.name}
              </button>
            );
          })}
        </div>
      </div>

      <div id="live-demo-panel" role="tabpanel" className="grid md:grid-cols-[240px_1fr]">
        <div className="border-b border-line bg-subtle p-3 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between px-2 pb-2">
            <p className="pf-label">Sections</p>
            {hidden.size > 0 && (
              <button
                type="button"
                onClick={() => setHidden(new Set())}
                className="flex items-center gap-1 rounded px-1 text-xs text-muted transition-colors hover:text-ink"
              >
                <RotateCcw className="size-3" aria-hidden /> Reset
              </button>
            )}
          </div>
          <ul className="grid grid-cols-2 gap-0.5 md:grid-cols-1">
            {config.sections.map((section) => {
              const definition = getSectionDefinition(section.type);
              const Icon = sectionIcon(definition.meta.icon);
              const off = !section.visible;
              return (
                <li key={section.id}>
                  <button
                    type="button"
                    onClick={() => toggle(section.id)}
                    aria-pressed={!off}
                    className={cn(
                      'group flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-wash',
                      off ? 'text-faint' : 'text-ink',
                    )}
                  >
                    <Icon className="size-3.5 shrink-0" aria-hidden />
                    <span className={cn('min-w-0 flex-1 truncate', off && 'line-through')}>
                      {definition.meta.name}
                    </span>
                    {off ? (
                      <EyeOff className="size-3.5 shrink-0" aria-hidden />
                    ) : (
                      <Eye
                        className="size-3.5 shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100 [@media(hover:none)]:opacity-100"
                        aria-hidden
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 px-2 text-xs text-muted">
            Click a section to hide or show it. {visibleCount} of {config.sections.length} visible.
          </p>
          <div className="mt-4 hidden px-2 md:block">
            <LinkButton to="/templates" size="sm" variant="secondary" className="w-full">
              Use this template
            </LinkButton>
          </div>
        </div>

        <div className="min-w-0 p-3 sm:p-5">
          <div className="overflow-hidden rounded-lg border border-line">
            <div className="flex items-center gap-2 border-b border-line bg-subtle px-3 py-1.5">
              <BookOpen className="size-4 shrink-0 text-muted" aria-hidden />
              <span className="text-sm font-medium text-ink">README.md</span>
              <div className="ml-auto flex gap-0.5" role="group" aria-label="View">
                {(['preview', 'markdown'] as const).map((entry) => (
                  <button
                    key={entry}
                    type="button"
                    aria-pressed={view === entry}
                    onClick={() => setView(entry)}
                    className={cn(
                      'rounded px-2 py-1 text-xs capitalize transition-colors',
                      view === entry
                        ? 'bg-surface font-medium text-ink shadow-sm ring-1 ring-line'
                        : 'text-muted hover:text-ink',
                    )}
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </div>
            <div className="pf-scroll h-[30rem] overflow-y-auto bg-canvas">
              {view === 'preview' ? (
                <div className="px-5 py-6 sm:px-8">
                  <MarkdownView
                    markdown={markdown}
                    emptyLabel="Every section is hidden — the README is empty."
                  />
                </div>
              ) : (
                <pre className="p-4 font-mono text-2xs leading-relaxed text-ink">
                  <code>{markdown}</code>
                </pre>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
