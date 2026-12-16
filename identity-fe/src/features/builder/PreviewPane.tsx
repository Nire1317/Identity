import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Copy,
  Maximize2,
  Monitor,
  Moon,
  MousePointerClick,
  Smartphone,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import type { ProjectConfig } from '@profileforge/shared';
import { getSectionDefinition } from '@profileforge/component-library';
import { cn } from '../../lib/cn';
import { copyToClipboard } from '../../lib/download';
import { renderMarkdown } from '../../lib/markdown';
import { sectionPreviewMarkdown } from '../../lib/preview';
import { useTheme, type ResolvedTheme } from '../../lib/theme';
import { prefersReducedMotion } from '../../components/motion/Reveal';
import { MarkdownView } from '../../components/MarkdownView';

type Tab = 'preview' | 'markdown';
type Width = 'mobile' | 'github' | 'full';

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'preview', label: 'Preview' },
  { id: 'markdown', label: 'Markdown' },
];

const WIDTHS: Array<{ id: Width; label: string; icon: typeof Monitor; className: string }> = [
  { id: 'mobile', label: 'Phone width', icon: Smartphone, className: 'max-w-[390px]' },
  { id: 'github', label: 'GitHub width', icon: Monitor, className: 'max-w-[880px]' },
  { id: 'full', label: 'Full width', icon: Maximize2, className: 'max-w-none' },
];

const toolButton =
  'grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-wash hover:text-ink';

interface Block {
  id: string;
  name: string;
  html: string;
}

/**
 * One rendered section. Kept as its own component so a section's HTML is only re-rendered
 * when its own Markdown changes.
 */
function PreviewBlock({
  block,
  selected,
  inspect,
}: {
  block: Block;
  selected: boolean;
  inspect: boolean;
}) {
  return (
    <div
      data-section-id={block.id}
      data-selected={selected || undefined}
      className={cn(
        'group/block relative scroll-mt-14 rounded-md outline-1 outline-offset-[10px] transition-[outline-color] duration-150',
        inspect && 'cursor-pointer',
        inspect &&
          (selected
            ? 'outline outline-ink/45'
            : 'outline-dashed outline-transparent hover:outline-line-strong'),
      )}
    >
      {inspect && (
        <span
          className={cn(
            'pointer-events-none absolute -left-[11px] -top-[31px] z-10 rounded-t px-1.5 py-0.5 font-sans text-2xs font-medium transition-opacity duration-150',
            selected
              ? 'bg-ink text-canvas opacity-100'
              : 'bg-line-strong text-ink opacity-0 group-hover/block:opacity-100',
          )}
          aria-hidden
        >
          {block.name}
        </span>
      )}
      {/* Sanitized with DOMPurify inside renderMarkdown. */}
      <div className="pf-block-body" dangerouslySetInnerHTML={{ __html: block.html }} />
    </div>
  );
}

/** Generated Markdown with line numbers. The numbers are not selectable, so copying is clean. */
function MarkdownSource({ markdown }: { markdown: string }) {
  const lines = useMemo(() => markdown.replace(/\n$/, '').split('\n'), [markdown]);
  const gutter = `${String(lines.length).length + 1}ch`;
  return (
    <pre className="pf-scroll mx-auto w-full max-w-[980px] overflow-auto rounded-lg border border-line bg-canvas py-3 font-mono text-xs leading-relaxed text-ink">
      <code className="block min-w-max">
        {lines.map((line, index) => (
          <span key={index} className="flex pr-4 hover:bg-subtle">
            <span
              className="sticky left-0 shrink-0 select-none bg-canvas pl-3 pr-4 text-right text-faint"
              style={{ width: `calc(${gutter} + 1.75rem)` }}
              aria-hidden
            >
              {index + 1}
            </span>
            <span className="whitespace-pre">{line || ' '}</span>
            {'\n'}
          </span>
        ))}
      </code>
    </pre>
  );
}

export function PreviewPane({
  config,
  markdown,
  assetUrls,
  username,
  repoLabel,
  warnings,
  errors,
  selectedId,
  onSelectSection,
  onNotify,
}: {
  config: ProjectConfig;
  markdown: string;
  assetUrls: Map<string, string>;
  username?: string;
  repoLabel: string;
  warnings: string[];
  errors: string[];
  selectedId: string | null;
  onSelectSection: (id: string) => void;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const { resolved } = useTheme();
  const [tab, setTab] = useState<Tab>('preview');
  const [width, setWidth] = useState<Width>('github');
  const [scheme, setScheme] = useState<ResolvedTheme | null>(null);
  const [inspect, setInspect] = useState(true);
  const [copied, setCopied] = useState(false);
  const [dismissedKey, setDismissedKey] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pickedInPreview = useRef(false);
  // Markdown → sanitized HTML, so typing in one section doesn't re-parse the others.
  const htmlCache = useRef(new Map<string, string>());

  const previewScheme = scheme ?? resolved;
  const issueKey = [...errors, ...warnings].join('\n');
  const showIssues = issueKey !== '' && issueKey !== dismissedKey;

  // A new set of problems re-opens the notice.
  useEffect(() => {
    if (issueKey === '') setDismissedKey(null);
  }, [issueKey]);

  // The same per-section output the engine joins into README.md, kept apart so each section
  // can be pointed at and selected in the preview.
  const blocks = useMemo<Block[]>(() => {
    const previous = htmlCache.current;
    const next = new Map<string, string>();
    const toHtml = (source: string) => {
      const html = next.get(source) ?? previous.get(source) ?? renderMarkdown(source);
      next.set(source, html);
      return html;
    };
    const result = config.sections
      .filter((section) => section.visible)
      .map((section) => ({
        id: section.id,
        name: getSectionDefinition(section.type).meta.name,
        markdown: sectionPreviewMarkdown(section, config, assetUrls, username),
      }))
      .filter((block) => block.markdown.trim() !== '')
      .map(({ markdown: source, ...rest }) => ({ ...rest, html: toHtml(source) }));
    htmlCache.current = next;
    return result;
  }, [config, assetUrls, username]);

  // Selecting a section elsewhere scrolls the preview to it and briefly marks it.
  useEffect(() => {
    if (!selectedId || tab !== 'preview') return;
    if (pickedInPreview.current) {
      pickedInPreview.current = false;
      return;
    }
    const container = scrollRef.current;
    const element = container?.querySelector<HTMLElement>(
      `[data-section-id="${CSS.escape(selectedId)}"]`,
    );
    if (!container || !element) return;
    const box = container.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const inView = rect.top >= box.top + 8 && rect.top <= box.bottom - 120;
    if (!inView) {
      element.scrollIntoView({
        behavior: prefersReducedMotion() ? 'auto' : 'smooth',
        block: 'start',
      });
    }
    element.classList.remove('pf-flash');
    void element.offsetWidth; // restart the animation
    element.classList.add('pf-flash');
  }, [selectedId, tab]);

  const pick = (event: MouseEvent<HTMLDivElement>) => {
    if (!inspect) return;
    const target = event.target as HTMLElement;
    // Links in the README keep working.
    if (target.closest('a')) return;
    const block = target.closest<HTMLElement>('[data-section-id]');
    const id = block?.dataset.sectionId;
    if (!id) return;
    pickedInPreview.current = true;
    onSelectSection(id);
  };

  const copy = async () => {
    const ok = await copyToClipboard(markdown);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } else {
      onNotify('Copy failed. Select the Markdown manually.', 'error');
    }
  };

  const lineCount = markdown ? markdown.split('\n').length : 0;
  const widthClass = WIDTHS.find((entry) => entry.id === width)?.className ?? 'max-w-[880px]';

  return (
    <div className="flex h-full min-h-0 flex-col bg-subtle">
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-line bg-canvas px-3">
        <div
          role="tablist"
          aria-label="Preview mode"
          className="flex items-center gap-0.5 rounded-lg bg-wash p-0.5"
        >
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              aria-selected={tab === entry.id}
              onClick={() => setTab(entry.id)}
              className={cn(
                'rounded-md px-2.5 py-1 text-sm transition-[color,background-color,box-shadow]',
                tab === entry.id
                  ? 'bg-canvas font-medium text-ink shadow-sm'
                  : 'text-muted hover:text-ink',
              )}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <span className="hidden font-mono text-2xs text-faint xl:block">
          {lineCount.toLocaleString()} lines · {markdown.length.toLocaleString()} chars
        </span>

        <div className="ml-auto flex items-center gap-0.5">
          {tab === 'preview' && (
            <>
              <div
                role="group"
                aria-label="Preview width"
                className="mr-1 hidden items-center gap-0.5 border-r border-line pr-1.5 lg:flex"
              >
                {WIDTHS.map((entry) => {
                  const Icon = entry.icon;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setWidth(entry.id)}
                      aria-pressed={width === entry.id}
                      aria-label={entry.label}
                      title={entry.label}
                      className={cn(toolButton, width === entry.id && 'bg-wash text-ink')}
                    >
                      <Icon className="size-4" />
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setScheme(previewScheme === 'dark' ? 'light' : 'dark')}
                aria-label={
                  previewScheme === 'dark' ? 'Preview in light mode' : 'Preview in dark mode'
                }
                title={
                  previewScheme === 'dark'
                    ? 'Preview as GitHub light mode'
                    : 'Preview as GitHub dark mode'
                }
                className={toolButton}
              >
                {previewScheme === 'dark' ? (
                  <Moon className="size-4" />
                ) : (
                  <Sun className="size-4" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setInspect((value) => !value)}
                aria-pressed={inspect}
                aria-label="Select sections by clicking the preview"
                title={
                  inspect
                    ? 'Clicking the preview selects a section (on)'
                    : 'Clicking the preview selects a section (off)'
                }
                className={cn(toolButton, inspect && 'bg-wash text-ink')}
              >
                <MousePointerClick className="size-4" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => void copy()}
            className="ml-1 flex h-8 items-center gap-1.5 rounded-md px-2 text-sm text-muted transition-colors hover:bg-wash hover:text-ink"
            aria-label="Copy Markdown"
          >
            {copied ? <Check className="size-4 text-success" /> : <Copy className="size-4" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>

      {showIssues && (
        <div className="pf-rise shrink-0 border-b border-line bg-canvas px-3 py-2" role="status">
          <div className="flex items-start gap-2">
            <ul className="min-w-0 flex-1 space-y-1">
              {errors.map((error) => (
                <li key={error} className="flex items-start gap-1.5 text-xs text-danger">
                  <XCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
                  {error}
                </li>
              ))}
              {warnings.slice(0, 3).map((warning) => (
                <li key={warning} className="flex items-start gap-1.5 text-xs text-muted">
                  <AlertTriangle className="mt-0.5 size-3.5 shrink-0 text-warning" aria-hidden />
                  {warning}
                </li>
              ))}
              {warnings.length > 3 && (
                <li className="pl-5 text-xs text-faint">
                  and {warnings.length - 3} more warning{warnings.length - 3 === 1 ? '' : 's'}
                </li>
              )}
            </ul>
            <button
              type="button"
              onClick={() => setDismissedKey(issueKey)}
              className="grid size-6 shrink-0 place-items-center rounded text-muted transition-colors hover:bg-wash hover:text-ink"
              aria-label="Dismiss notices"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      <div ref={scrollRef} className="pf-scroll min-h-0 flex-1 overflow-auto p-3 sm:p-6">
        {tab === 'preview' ? (
          <article
            className={cn(
              `pf-scheme-${previewScheme}`,
              'mx-auto w-full overflow-hidden rounded-lg border border-line bg-canvas shadow-sm transition-[max-width] duration-300 ease-out',
              widthClass,
            )}
            aria-label="README preview"
          >
            <header className="flex items-center gap-2 border-b border-line px-4 py-2.5">
              <BookOpen className="size-4 text-muted" aria-hidden />
              <span className="text-sm font-medium text-ink">README.md</span>
              <span className="ml-auto truncate font-mono text-xs text-muted">{repoLabel}</span>
            </header>
            {/* Click-to-select is a pointer shortcut; the outline is the keyboard path. */}
            <div className="px-5 pb-6 pt-10 sm:px-8 sm:pb-8" onClick={pick}>
              {blocks.length === 0 ? (
                <MarkdownView
                  markdown=""
                  emptyLabel="Your README is empty. Add a section to see it here."
                />
              ) : (
                <div className="markdown-body pf-blocks">
                  {blocks.map((block) => (
                    <PreviewBlock
                      key={block.id}
                      block={block}
                      selected={block.id === selectedId}
                      inspect={inspect}
                    />
                  ))}
                </div>
              )}
            </div>
          </article>
        ) : (
          <MarkdownSource markdown={markdown} />
        )}
      </div>
    </div>
  );
}
