import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  CircleAlert,
  Download,
  Keyboard,
  Loader2,
  Redo2,
  Undo2,
  Upload,
} from 'lucide-react';
import { cn } from '../../lib/cn';
import { Button } from '../../components/ui/Button';

const iconButton =
  'grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-wash hover:text-ink disabled:pointer-events-none disabled:opacity-30';

export function BuilderToolbar({
  title,
  onTitleChange,
  dirty,
  saving,
  saveError,
  lastSavedLabel,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onSave,
  onExport,
  onPublish,
  publishDisabled,
  publishDisabledReason,
  onShowShortcuts,
}: {
  onShowShortcuts: () => void;
  title: string;
  onTitleChange: (next: string) => void;
  dirty: boolean;
  saving: boolean;
  saveError: string | null;
  lastSavedLabel: string;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onSave: () => void;
  onExport: () => void;
  onPublish: () => void;
  publishDisabled: boolean;
  publishDisabledReason?: string;
}) {
  const status = saving
    ? { label: 'Saving…', className: 'border-line text-muted' }
    : saveError
      ? { label: 'Not saved', className: 'border-danger/30 bg-danger/5 text-danger' }
      : dirty
        ? { label: 'Unsaved changes', className: 'border-line text-muted' }
        : { label: lastSavedLabel, className: 'border-line text-muted' };
  const statusIcon = saving ? (
    <Loader2 className="size-3 animate-spin" aria-hidden />
  ) : saveError ? (
    <CircleAlert className="size-3" aria-hidden />
  ) : dirty ? (
    <span className="relative flex size-1.5" aria-hidden>
      <span className="absolute inset-0 animate-ping rounded-full bg-muted/50 motion-reduce:hidden" />
      <span className="relative size-1.5 rounded-full bg-muted" />
    </span>
  ) : (
    <Check className="size-3" aria-hidden />
  );

  return (
    <div className="flex h-12 shrink-0 items-center gap-1.5 border-b border-line bg-canvas px-2 sm:gap-2 sm:px-3">
      <Link
        to="/dashboard"
        className={iconButton}
        aria-label="Back to projects"
        title="Back to projects"
      >
        <ArrowLeft className="size-4" />
      </Link>

      <div className="flex min-w-0 flex-1 items-center gap-3">
        <input
          value={title}
          maxLength={120}
          onChange={(event) => onTitleChange(event.target.value)}
          aria-label="Project title"
          title="Rename project"
          className="h-8 w-full min-w-0 max-w-xs truncate rounded-md border border-transparent bg-transparent px-2 text-sm font-medium text-ink transition-colors hover:border-line focus:border-ink/40 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-ink/10"
        />
        {(saving || dirty || saveError) && (
          <span
            className={cn(
              'size-1.5 shrink-0 rounded-full md:hidden',
              saveError ? 'bg-danger' : 'bg-faint',
            )}
            title={status.label}
            aria-hidden
          />
        )}
        {/* Announced at every width; the pill below is the visual version. */}
        <p className="sr-only" role="status">
          {status.label}
        </p>
        <p
          className={cn(
            'hidden shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs md:flex',
            status.className,
          )}
          title={saveError ?? undefined}
          aria-hidden
        >
          {statusIcon}
          {status.label}
        </p>
      </div>

      <button
        type="button"
        onClick={onShowShortcuts}
        className={cn(iconButton, 'hidden md:grid')}
        aria-label="Keyboard shortcuts"
        title="Keyboard shortcuts (?)"
      >
        <Keyboard className="size-4" />
      </button>

      <div className="flex items-center">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={iconButton}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="size-4" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className={iconButton}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
        >
          <Redo2 className="size-4" />
        </button>
      </div>

      <div className="mx-1 hidden h-5 w-px bg-line sm:block" aria-hidden />

      <Button
        size="sm"
        variant="ghost"
        onClick={onSave}
        disabled={saving}
        className="hidden sm:inline-flex"
        title="Save now and keep a restorable version (Ctrl+S)"
      >
        Save version
      </Button>
      <Button
        size="sm"
        variant="secondary"
        onClick={onExport}
        icon={<Download className="size-4" />}
        aria-label="Export"
        title="Export Markdown and assets"
      >
        <span className="hidden sm:inline">Export</span>
      </Button>
      <Button
        size="sm"
        variant="primary"
        onClick={onPublish}
        disabled={publishDisabled}
        icon={<Upload className="size-4" />}
        aria-label="Publish"
        title={publishDisabled ? publishDisabledReason : 'Publish to GitHub'}
      >
        <span className="hidden sm:inline">Publish</span>
      </Button>
    </div>
  );
}
