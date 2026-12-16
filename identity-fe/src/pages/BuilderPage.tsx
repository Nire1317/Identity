import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Eye, Layers, RefreshCw, SlidersHorizontal } from 'lucide-react';
import type { SectionType } from '@profileforge/shared';
import { getSectionDefinition } from '@profileforge/component-library';
import { cn } from '../lib/cn';
import { generatePreview } from '../lib/preview';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  addSection,
  duplicateSectionAction,
  loadProject,
  moveSection,
  redo,
  removeSection,
  resetBuilder,
  saveProject,
  selectCanRedo,
  selectCanUndo,
  selectConfig,
  selectIsDirty,
  selectSection,
  setSectionVisible,
  setTitle,
  undo,
} from '../store/builderSlice';
import { pushToast } from '../store/toastSlice';
import { BuilderToolbar } from '../features/builder/BuilderToolbar';
import { PreviewPane } from '../features/builder/PreviewPane';
import { PropertyPanel } from '../features/builder/PropertyPanel';
import { SectionOutline } from '../features/builder/SectionOutline';
import { SectionPalette } from '../features/builder/SectionPalette';
import { ExportDialog } from '../features/publish/ExportDialog';
import { PublishDialog } from '../features/publish/PublishDialog';
import { Button, LinkButton } from '../components/ui/Button';
import { Skeleton } from '../components/ui/Feedback';
import { Modal } from '../components/ui/Modal';

/** Below this width the builder shows one panel at a time. Matches Tailwind's `lg`. */
const SINGLE_PANE_QUERY = '(max-width: 1023px)';

type MobilePane = 'sections' | 'preview' | 'properties';

const SHORTCUTS: Array<{ label: string; keys: string[] }> = [
  { label: 'Undo', keys: ['Ctrl', 'Z'] },
  { label: 'Redo', keys: ['Ctrl', 'Shift', 'Z'] },
  { label: 'Save a version', keys: ['Ctrl', 'S'] },
  { label: 'Previous section', keys: ['Alt', '↑'] },
  { label: 'Next section', keys: ['Alt', '↓'] },
  { label: 'Show shortcuts', keys: ['?'] },
];

/** Placeholder in the shape of the builder while the project loads. */
function BuilderSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col" aria-busy aria-live="polite">
      <span className="sr-only">Opening your project…</span>
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-3">
        <Skeleton className="size-8" />
        <Skeleton className="h-4 w-40" />
        <Skeleton className="ml-auto h-8 w-20" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="flex min-h-0 flex-1">
        <div className="hidden w-[240px] shrink-0 space-y-2 border-r border-line p-3 lg:block xl:w-[264px]">
          {Array.from({ length: 7 }).map((_, index) => (
            <Skeleton key={index} className="h-8" />
          ))}
        </div>
        <div className="flex-1 bg-subtle p-6">
          <div className="mx-auto max-w-[880px] space-y-4 rounded-lg border border-line bg-canvas p-8">
            <Skeleton className="h-40" />
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-6 w-1/4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
        <div className="hidden w-[300px] shrink-0 space-y-4 border-l border-line p-4 lg:block xl:w-[340px]">
          <Skeleton className="h-5 w-2/3" />
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="space-y-2">
              <Skeleton className="h-3 w-1/3" />
              <Skeleton className="h-9" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function useAutosave(enabled: boolean) {
  const dispatch = useAppDispatch();
  const dirty = useAppSelector(selectIsDirty);
  const saveStatus = useAppSelector((state) => state.builder.saveStatus);
  const revision = useAppSelector((state) => state.builder.revision);

  useEffect(() => {
    if (!enabled || !dirty || saveStatus !== 'idle') return;
    const timer = window.setTimeout(() => {
      void dispatch(saveProject());
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [dispatch, enabled, dirty, saveStatus, revision]);
}

function useUnsavedWarning(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);
}

export function BuilderPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const config = useAppSelector(selectConfig);
  const projectId = useAppSelector((state) => state.builder.projectId);
  const selectedId = useAppSelector((state) => state.builder.selectedSectionId);
  const loadStatus = useAppSelector((state) => state.builder.loadStatus);
  const loadError = useAppSelector((state) => state.builder.loadError);
  const dirty = useAppSelector(selectIsDirty);
  const saveStatus = useAppSelector((state) => state.builder.saveStatus);
  const saveError = useAppSelector((state) => state.builder.saveError);
  const lastSavedAt = useAppSelector((state) => state.builder.lastSavedAt);
  const canUndo = useAppSelector(selectCanUndo);
  const canRedo = useAppSelector(selectCanRedo);
  const user = useAppSelector((state) => state.auth.user);
  const githubOAuthConfigured = useAppSelector((state) => state.auth.githubOAuthConfigured);

  const [pane, setPane] = useState<MobilePane>('preview');
  const [exportOpen, setExportOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const saveRequested = useRef(false);

  useEffect(() => {
    if (!id) {
      navigate('/dashboard', { replace: true });
      return;
    }
    void dispatch(loadProject(id));
    return () => {
      dispatch(resetBuilder());
    };
  }, [dispatch, id, navigate]);

  useAutosave(Boolean(projectId) && loadStatus === 'ready');
  useUnsavedWarning(dirty && Boolean(projectId));

  const preview = useMemo(() => generatePreview(config, user?.login), [config, user?.login]);

  useEffect(() => {
    if (!saveRequested.current) return;
    if (saveStatus === 'idle' && !dirty) {
      saveRequested.current = false;
      dispatch(pushToast({ message: 'Draft saved.', tone: 'success' }));
    } else if (saveStatus === 'error') {
      saveRequested.current = false;
      dispatch(pushToast({ message: saveError ?? 'Could not save the draft.', tone: 'error' }));
    }
  }, [saveStatus, dirty, saveError, dispatch]);

  // Kept in a ref so the keyboard handler below always sees the current order and selection.
  const navigation = useRef({ ids: [] as string[], selectedId: null as string | null });
  navigation.current = {
    ids: config?.sections.map((section) => section.id) ?? [],
    selectedId,
  };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      if (target?.isContentEditable) return;
      // A dialog is open; leave its keys alone.
      if (document.querySelector('[role="dialog"]')) return;

      if (event.key === '?' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setShortcutsOpen(true);
        return;
      }

      if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        const { ids, selectedId: current } = navigation.current;
        if (ids.length === 0) return;
        event.preventDefault();
        const index = current ? ids.indexOf(current) : -1;
        const nextIndex =
          event.key === 'ArrowUp'
            ? index <= 0
              ? 0
              : index - 1
            : index === -1
              ? 0
              : Math.min(index + 1, ids.length - 1);
        dispatch(selectSection(ids[nextIndex]!));
        return;
      }

      const mod = event.metaKey || event.ctrlKey;
      if (!mod) return;
      if (event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault();
        dispatch(undo());
      } else if (event.key.toLowerCase() === 'z' && event.shiftKey) {
        event.preventDefault();
        dispatch(redo());
      } else if (event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveRequested.current = true;
        void dispatch(saveProject({ snapshot: true }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dispatch]);

  const notify = useCallback(
    (message: string, tone: 'success' | 'error' | 'info' = 'info') => {
      dispatch(pushToast({ message, tone }));
    },
    [dispatch],
  );

  const selectOnMobile = useCallback(
    (sectionId: string | null) => {
      dispatch(selectSection(sectionId));
      if (window.matchMedia(SINGLE_PANE_QUERY).matches) setPane('properties');
    },
    [dispatch],
  );

  const addAndFocus = (type: SectionType) => {
    dispatch(addSection(type));
    if (window.matchMedia(SINGLE_PANE_QUERY).matches) setPane('properties');
  };

  const lastSavedLabel = useMemo(() => {
    if (!lastSavedAt) return 'Not saved yet';
    const date = new Date(lastSavedAt);
    const diff = Date.now() - date.getTime();
    if (diff < 60_000) return 'Saved just now';
    return `Saved ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }, [lastSavedAt]);

  if (loadStatus === 'loading' || loadStatus === 'idle') {
    return <BuilderSkeleton />;
  }

  if (loadStatus === 'error' || !config) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-start justify-center px-6">
        <h1 className="text-lg font-semibold text-ink">This project couldn’t be opened</h1>
        <p className="mt-1 text-sm text-muted">
          {loadError ?? 'It may have been deleted, or the server is unavailable.'}
        </p>
        <div className="mt-5 flex gap-2">
          {id && (
            <Button
              variant="primary"
              size="sm"
              icon={<RefreshCw className="size-3.5" />}
              onClick={() => void dispatch(loadProject(id))}
            >
              Retry
            </Button>
          )}
          <LinkButton to="/dashboard" variant="secondary" size="sm">
            Back to projects
          </LinkButton>
        </div>
      </div>
    );
  }

  const selectedSection = config.sections.find((section) => section.id === selectedId);
  const mobilePanes: Array<{ id: MobilePane; label: string; icon: typeof Layers }> = [
    { id: 'sections', label: 'Sections', icon: Layers },
    { id: 'properties', label: 'Edit', icon: SlidersHorizontal },
    { id: 'preview', label: 'Preview', icon: Eye },
  ];

  const removeWithNotice = (sectionId: string) => {
    const section = config.sections.find((entry) => entry.id === sectionId);
    dispatch(removeSection(sectionId));
    if (section) {
      dispatch(
        pushToast({
          message: `${getSectionDefinition(section.type).meta.name} deleted.`,
          detail: 'Press Ctrl+Z to undo.',
          tone: 'info',
        }),
      );
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      <BuilderToolbar
        title={config.title}
        onTitleChange={(next) => dispatch(setTitle(next))}
        dirty={dirty}
        saving={saveStatus === 'saving'}
        saveError={saveStatus === 'error' ? saveError : null}
        lastSavedLabel={lastSavedLabel}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={() => dispatch(undo())}
        onRedo={() => dispatch(redo())}
        onSave={() => {
          saveRequested.current = true;
          void dispatch(saveProject({ snapshot: true }));
        }}
        onExport={() => setExportOpen(true)}
        onPublish={() => setPublishOpen(true)}
        onShowShortcuts={() => setShortcutsOpen(true)}
        publishDisabled={preview.errors.length > 0}
        publishDisabledReason="Fix the errors shown above the preview before publishing."
      />

      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Sections"
          className={cn(
            'pf-page w-full shrink-0 flex-col border-r border-line bg-canvas lg:w-[240px] xl:w-[264px]',
            pane === 'sections' ? 'flex' : 'hidden',
            'lg:flex',
          )}
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
            <h2 className="text-sm font-medium text-ink">Sections</h2>
            <span className="text-xs tabular-nums text-muted">{config.sections.length}</span>
          </div>
          <div className="pf-scroll min-h-0 flex-1 overflow-y-auto p-2">
            <SectionOutline
              sections={config.sections}
              selectedId={selectedId}
              onSelect={selectOnMobile}
              onMove={(from, to) => dispatch(moveSection({ from, to }))}
              onToggleVisible={(section) =>
                dispatch(setSectionVisible({ sectionId: section.id, visible: !section.visible }))
              }
              onDuplicate={(sectionId) => dispatch(duplicateSectionAction(sectionId))}
              onRemove={removeWithNotice}
            />
          </div>
          <div className="shrink-0 border-t border-line p-2">
            <SectionPalette onAdd={addAndFocus} sectionCount={config.sections.length} />
          </div>
        </aside>

        <section
          aria-label="Preview"
          className={cn(
            'pf-page min-w-0 flex-1 flex-col',
            pane === 'preview' ? 'flex' : 'hidden',
            'lg:flex',
          )}
        >
          <PreviewPane
            config={config}
            markdown={preview.markdown}
            assetUrls={preview.assetUrls}
            username={user?.login}
            repoLabel={`${user?.login ?? 'your-username'}/${user?.login ?? 'your-username'}`}
            warnings={preview.warnings}
            errors={preview.errors}
            selectedId={selectedId}
            onSelectSection={selectOnMobile}
            onNotify={notify}
          />
        </section>

        <aside
          aria-label="Properties"
          className={cn(
            'pf-page w-full shrink-0 flex-col border-l border-line bg-canvas lg:w-[300px] xl:w-[340px]',
            pane === 'properties' ? 'flex' : 'hidden',
            'lg:flex',
          )}
        >
          <PropertyPanel />
        </aside>
      </div>

      <nav
        aria-label="Builder panels"
        className="grid shrink-0 grid-cols-3 border-t border-line bg-canvas pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {mobilePanes.map((entry) => {
          const Icon = entry.icon;
          const active = pane === entry.id;
          const hint =
            entry.id === 'properties' && selectedSection
              ? getSectionDefinition(selectedSection.type).meta.name
              : null;
          return (
            <button
              key={entry.id}
              type="button"
              onClick={() => setPane(entry.id)}
              className={cn(
                'relative flex min-w-0 flex-col items-center gap-0.5 px-2 py-2 text-2xs transition-colors',
                active ? 'font-medium text-ink' : 'text-muted',
              )}
              aria-pressed={active}
            >
              {active && <span className="absolute inset-x-6 top-0 h-0.5 bg-ink" aria-hidden />}
              <Icon className="size-4" aria-hidden />
              <span className="max-w-full truncate">{hint ? `Edit · ${hint}` : entry.label}</span>
            </button>
          );
        })}
      </nav>

      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        config={config}
        onNotify={notify}
      />

      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Keyboard shortcuts"
        size="sm"
      >
        <dl className="divide-y divide-line">
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.label} className="flex items-center justify-between gap-4 py-2.5">
              <dt className="text-sm text-ink">{shortcut.label}</dt>
              <dd className="flex shrink-0 items-center gap-1">
                {shortcut.keys.map((key) => (
                  <kbd key={key} className="pf-kbd">
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted">
          On a Mac, use ⌘ instead of Ctrl. Shortcuts don’t fire while you’re typing in a field.
        </p>
      </Modal>

      {projectId && (
        <PublishDialog
          open={publishOpen}
          onClose={() => setPublishOpen(false)}
          projectId={projectId}
          githubConfigured={githubOAuthConfigured}
          onPublished={() => undefined}
          onNotify={notify}
        />
      )}
    </div>
  );
}
