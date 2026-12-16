import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { TemplateDTO } from '@profileforge/shared';
import { getSectionDefinition, officialTemplates } from '@profileforge/component-library';
import { api, errorMessage } from '../lib/api';
import { cn } from '../lib/cn';
import { generatePreview, SAMPLE_GITHUB_USERNAME } from '../lib/preview';
import { SITE } from '../lib/site';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { loadTemplates } from '../store/catalogSlice';
import { signInWithDev } from '../store/authSlice';
import { pushToast } from '../store/toastSlice';
import { Button } from '../components/ui/Button';
import { Alert, Skeleton } from '../components/ui/Feedback';
import { Modal } from '../components/ui/Modal';
import { MarkdownView } from '../components/MarkdownView';
import { Accent } from '../components/Accent';
import { Reveal } from '../components/motion/Reveal';

/** Scale of the README thumbnail relative to the real page. */
const THUMB_SCALE = 0.4;

/**
 * A scaled-down render of the template's actual README. While its card is hovered it scrolls
 * slowly to the bottom, so the whole profile can be skimmed without opening the preview.
 */
function ReadmeThumbnail({ markdown }: { markdown: string }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    const frame = frameRef.current;
    const page = pageRef.current;
    if (!frame || !page) return;
    // offsetHeight ignores the scale transform, so convert to on-screen pixels.
    const measure = () =>
      setShift(Math.max(0, Math.round(page.offsetHeight * THUMB_SCALE - frame.clientHeight)));
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(page);
    return () => observer.disconnect();
  }, [markdown]);

  return (
    <div ref={frameRef} className="relative h-56 overflow-hidden bg-canvas" aria-hidden inert>
      <div
        className="absolute inset-x-0 top-0 transition-transform ease-in-out group-hover/card:[transform:translateY(var(--pf-shift))]"
        style={
          {
            '--pf-shift': `-${shift}px`,
            transitionDuration: `${Math.min(Math.max(shift * 9, 900), 4200)}ms`,
          } as CSSProperties
        }
      >
        <div
          ref={pageRef}
          className="pointer-events-none w-[250%] origin-top-left scale-[0.4] px-10 py-8"
        >
          <MarkdownView markdown={markdown} />
        </div>
      </div>
    </div>
  );
}

function sectionNames(template: TemplateDTO): string {
  return template.sections
    .map((type) => {
      try {
        return getSectionDefinition(type).meta.name;
      } catch {
        return type;
      }
    })
    .join(', ');
}

export function TemplatesPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { templates, status } = useAppSelector((state) => state.catalog);
  const user = useAppSelector((state) => state.auth.user);
  const devAuthEnabled = useAppSelector((state) => state.auth.devAuthEnabled);
  const githubOAuthConfigured = useAppSelector((state) => state.auth.githubOAuthConfigured);

  const [usingSlug, setUsingSlug] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<TemplateDTO | null>(null);

  useEffect(() => {
    if (status === 'idle') void dispatch(loadTemplates());
  }, [dispatch, status]);

  const gallery: TemplateDTO[] = useMemo(() => {
    if (templates.length > 0) return templates;
    return officialTemplates.map((template) => ({
      id: `official-${template.slug}`,
      slug: template.slug,
      name: template.name,
      description: template.description,
      category: template.category,
      tags: template.tags,
      accent: template.accent,
      sections: template.config.sections.map((section) => section.type),
      isOfficial: true,
      author: SITE.name,
      config: template.config,
    }));
  }, [templates]);

  const [category, setCategory] = useState<string>('all');
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const template of gallery) {
      counts.set(template.category, (counts.get(template.category) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count }));
  }, [gallery]);
  const visible = useMemo(
    () =>
      category === 'all' ? gallery : gallery.filter((template) => template.category === category),
    [gallery, category],
  );

  const thumbnails = useMemo(
    () =>
      new Map(
        gallery.map((template) => [
          template.slug,
          generatePreview(template.config, SAMPLE_GITHUB_USERNAME).markdown,
        ]),
      ),
    [gallery],
  );

  // Statistics use the visitor's own GitHub account once it's connected; otherwise a sample.
  const statsUsername = user?.connected ? user.login : SAMPLE_GITHUB_USERNAME;
  const previewMarkdown = useMemo(
    () => (previewTemplate ? generatePreview(previewTemplate.config, statsUsername).markdown : ''),
    [previewTemplate, statsUsername],
  );
  const previewHasStats = Boolean(previewTemplate?.sections.includes('githubStats'));

  const useTemplate = async (template: TemplateDTO) => {
    setUsingSlug(template.slug);
    try {
      if (!user) {
        if (githubOAuthConfigured) {
          window.location.href = api.githubLoginUrl();
          return;
        }
        if (!devAuthEnabled) {
          navigate('/signin', { state: { from: '/templates' } });
          return;
        }
        await dispatch(signInWithDev()).unwrap();
      }
      const response = await api.createProject({ templateSlug: template.slug });
      dispatch(pushToast({ message: `Created “${response.project.title}”.`, tone: 'success' }));
      navigate(`/builder/${response.project.id}`);
    } catch (caught) {
      dispatch(pushToast({ message: errorMessage(caught), tone: 'error' }));
    } finally {
      setUsingSlug(null);
    }
  };

  const showSkeletons = status === 'loading' && templates.length === 0;

  return (
    <div className="pf-page mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="max-w-2xl">
        <p className="pf-rise font-mono text-xs text-muted">
          {gallery.length} templates · start from any of them
        </p>
        <h1
          className="pf-rise mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
          style={{ '--pf-delay': '70ms' } as CSSProperties}
        >
          Templates <Accent>to start from.</Accent>
        </h1>
        <p
          className="pf-rise mt-3 text-base text-muted"
          style={{ '--pf-delay': '140ms' } as CSSProperties}
        >
          Each template creates a regular project. Change its sections, colours and copy afterwards
          — nothing is locked in.
          {!user && ' You’ll be asked to sign in when you use one.'}
        </p>
      </div>

      {status === 'error' && (
        <Alert tone="warning" className="mt-6">
          Templates couldn’t be loaded from the server, so the bundled versions are shown.
        </Alert>
      )}

      {!showSkeletons && categories.length > 1 && (
        <div
          className="pf-rise pf-scroll -mx-1 mt-8 flex gap-1 overflow-x-auto px-1 pb-1"
          style={{ '--pf-delay': '200ms' } as CSSProperties}
          role="group"
          aria-label="Filter by category"
        >
          {[{ name: 'all', count: gallery.length }, ...categories].map((entry) => {
            const active = category === entry.name;
            return (
              <button
                key={entry.name}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(entry.name)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors',
                  active
                    ? 'border-ink bg-ink text-canvas'
                    : 'border-line text-muted hover:border-line-strong hover:text-ink',
                )}
              >
                {entry.name === 'all' ? 'All' : entry.name}
                <span
                  className={cn('text-xs tabular-nums', active ? 'text-canvas/70' : 'text-faint')}
                >
                  {entry.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {showSkeletons ? (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy>
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-xl border border-line">
              <Skeleton className="h-56 rounded-none" />
              <div className="space-y-2 p-4">
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((template, index) => (
            <Reveal as="li" key={template.id} delay={(index % 3) * 90} className="flex">
              <div className="group/card flex w-full flex-col overflow-hidden rounded-xl border border-line bg-surface transition duration-300 hover:-translate-y-1 hover:border-line-strong hover:shadow-overlay">
                <button
                  type="button"
                  onClick={() => setPreviewTemplate(template)}
                  className="relative block border-b border-line text-left"
                  aria-label={`Preview ${template.name}`}
                >
                  <ReadmeThumbnail markdown={thumbnails.get(template.slug) ?? ''} />
                  <span
                    className="absolute bottom-3 right-3 inline-flex translate-y-1 items-center gap-1 rounded-full border border-line bg-canvas/90 px-3 py-1 text-xs font-medium text-ink opacity-0 shadow-sm backdrop-blur transition duration-300 group-hover/card:translate-y-0 group-hover/card:opacity-100"
                    aria-hidden
                  >
                    Preview
                    <ArrowUpRight className="size-3" />
                  </span>
                </button>

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="truncate text-base font-medium text-ink">{template.name}</h2>
                    <span className="shrink-0 text-xs text-muted">{template.category}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-muted">{template.description}</p>
                  <p
                    className="mt-2 line-clamp-1 text-xs text-faint"
                    title={sectionNames(template)}
                  >
                    {template.sections.length} sections · {sectionNames(template)}
                  </p>

                  <div className="mt-4 flex gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="primary"
                      className="flex-1"
                      loading={usingSlug === template.slug}
                      disabled={usingSlug !== null && usingSlug !== template.slug}
                      onClick={() => void useTemplate(template)}
                    >
                      Use template
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setPreviewTemplate(template)}
                    >
                      Preview
                    </Button>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      )}

      <Modal
        open={Boolean(previewTemplate)}
        onClose={() => setPreviewTemplate(null)}
        title={previewTemplate?.name ?? 'Template'}
        description={previewTemplate?.description}
        size="xl"
        tall
        footer={
          <>
            <Button variant="ghost" onClick={() => setPreviewTemplate(null)}>
              Close
            </Button>
            {previewTemplate && (
              <Button
                variant="primary"
                loading={usingSlug === previewTemplate.slug}
                onClick={() => void useTemplate(previewTemplate)}
              >
                Use this template
              </Button>
            )}
          </>
        }
      >
        <div className="mx-auto max-w-3xl py-2">
          {previewHasStats && statsUsername === SAMPLE_GITHUB_USERNAME && (
            <p className="mb-5 rounded-md border border-line bg-subtle px-3 py-2 text-xs text-muted">
              GitHub statistics below show{' '}
              <span className="font-mono">@{SAMPLE_GITHUB_USERNAME}</span> as a sample. Your project
              will use your own GitHub account.
            </p>
          )}
          <MarkdownView markdown={previewMarkdown} />
        </div>
      </Modal>
    </div>
  );
}
