import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Copy,
  ExternalLink,
  Github,
  MoreHorizontal,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import type { ProjectSummary, PublishStatus } from '@profileforge/shared';
import { api, errorMessage } from '../lib/api';
import { cn } from '../lib/cn';
import { formatDateTime, timeAgo } from '../lib/format';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { pushToast } from '../store/toastSlice';
import { AnchorButton, Button, LinkButton } from '../components/ui/Button';
import { Alert, Badge, EmptyState, Skeleton } from '../components/ui/Feedback';
import { Input } from '../components/ui/Inputs';
import { Menu, MenuItem, MenuLink, MenuSeparator } from '../components/ui/Menu';
import { Modal } from '../components/ui/Modal';

type Filter = 'all' | PublishStatus;

const STATUS_LABEL: Record<PublishStatus, string> = {
  draft: 'Draft',
  published: 'Published',
  failed: 'Publish failed',
};

function StatusBadge({ status }: { status: PublishStatus }) {
  const tone = status === 'published' ? 'success' : status === 'failed' ? 'danger' : 'neutral';
  return <Badge tone={tone}>{STATUS_LABEL[status]}</Badge>;
}

function GitHubStatus() {
  const user = useAppSelector((state) => state.auth.user);
  const githubOAuthConfigured = useAppSelector((state) => state.auth.githubOAuthConfigured);
  if (!user) return null;

  const repo = (
    <span className="font-mono text-xs text-ink">
      {user.login}/{user.login}
    </span>
  );

  if (user.connected) {
    return (
      <p className="flex items-start gap-2 text-sm text-muted">
        <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-success" aria-hidden />
        GitHub connected · publishes to {repo}
      </p>
    );
  }

  if (!githubOAuthConfigured) {
    return (
      <p className="flex items-start gap-2 text-sm text-muted">
        <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-faint" aria-hidden />
        Publishing is unavailable on this server (no GitHub OAuth app). Export still works.
      </p>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
      <span className="flex items-start gap-2">
        <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-faint" aria-hidden />
        GitHub not connected — connect it to publish to {repo}.
      </span>
      <AnchorButton
        href={api.githubLoginUrl()}
        external={false}
        size="sm"
        variant="secondary"
        icon={<Github className="size-3.5" />}
      >
        Connect GitHub
      </AnchorButton>
    </div>
  );
}

function ProjectRow({
  project,
  busy,
  onDuplicate,
  onDelete,
}: {
  project: ProjectSummary;
  busy: boolean;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const href = `/builder/${project.id}`;
  const published = project.publishStatus === 'published' && project.publishedUrl;

  return (
    <li
      className={cn(
        'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 py-3 transition-colors hover:bg-subtle',
        'md:grid-cols-[minmax(0,1fr)_140px_90px_120px_104px]',
        busy && 'opacity-60',
      )}
    >
      <div className="min-w-0">
        <Link to={href} className="block truncate text-sm font-medium text-ink hover:underline">
          {project.title}
        </Link>
        <p className="mt-0.5 truncate text-xs text-muted">
          {published ? (
            <a
              href={project.publishedUrl ?? undefined}
              target="_blank"
              rel="noreferrer noopener"
              className="font-mono hover:text-ink hover:underline"
            >
              {project.publishedRepo ?? 'github.com'}/{project.publishedPath ?? 'README.md'}
            </a>
          ) : (
            <span className="md:hidden">
              {STATUS_LABEL[project.publishStatus]} · {project.sectionCount} sections · edited{' '}
              {timeAgo(project.updatedAt)}
            </span>
          )}
          {!published && <span className="hidden md:inline">Not published</span>}
        </p>
      </div>

      <div className="hidden md:block">
        <StatusBadge status={project.publishStatus} />
      </div>
      <p className="hidden text-sm tabular-nums text-muted md:block">{project.sectionCount}</p>
      <p className="hidden text-sm text-muted md:block" title={formatDateTime(project.updatedAt)}>
        {timeAgo(project.updatedAt)}
      </p>

      <div className="row-span-2 flex items-center justify-end gap-1 md:row-span-1">
        <LinkButton to={href} size="sm" variant="secondary">
          Open
        </LinkButton>
        <Menu
          label={`More actions for ${project.title}`}
          width="w-48"
          triggerClassName="grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-wash hover:text-ink"
          trigger={<MoreHorizontal className="size-4" />}
        >
          <MenuItem icon={<Copy className="size-4" />} onSelect={onDuplicate} disabled={busy}>
            Duplicate
          </MenuItem>
          {published && (
            <MenuLink
              href={project.publishedUrl ?? undefined}
              target="_blank"
              rel="noreferrer noopener"
              icon={<ExternalLink className="size-4" />}
            >
              View on GitHub
            </MenuLink>
          )}
          <MenuSeparator />
          <MenuItem tone="danger" icon={<Trash2 className="size-4" />} onSelect={onDelete}>
            Delete…
          </MenuItem>
        </Menu>
      </div>
    </li>
  );
}

export function DashboardPage() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();

  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectSummary | null>(null);

  const load = useCallback(async () => {
    setStatus('loading');
    setError(null);
    try {
      const response = await api.listProjects();
      setProjects(response.projects);
      setStatus('ready');
    } catch (caught) {
      setError(errorMessage(caught));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const counts = useMemo(() => {
    const result: Record<Filter, number> = {
      all: projects.length,
      draft: 0,
      published: 0,
      failed: 0,
    };
    projects.forEach((project) => {
      result[project.publishStatus] += 1;
    });
    return result;
  }, [projects]);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return projects
      .filter((project) => filter === 'all' || project.publishStatus === filter)
      .filter(
        (project) =>
          !term ||
          project.title.toLowerCase().includes(term) ||
          (project.publishedRepo ?? '').toLowerCase().includes(term),
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [projects, query, filter]);

  const filters: Array<{ id: Filter; label: string }> = [
    { id: 'all', label: 'All' },
    { id: 'draft', label: 'Drafts' },
    { id: 'published', label: 'Published' },
    ...(counts.failed > 0 ? [{ id: 'failed' as const, label: 'Failed' }] : []),
  ];

  const createProject = async () => {
    setCreating(true);
    try {
      const response = await api.createProject({});
      navigate(`/builder/${response.project.id}`);
    } catch (caught) {
      dispatch(pushToast({ message: errorMessage(caught), tone: 'error' }));
      setCreating(false);
    }
  };

  const duplicate = async (project: ProjectSummary) => {
    setBusyId(project.id);
    try {
      const response = await api.duplicateProject(project.id);
      dispatch(pushToast({ message: `Duplicated “${project.title}”.`, tone: 'success' }));
      setProjects((current) => [response.project, ...current]);
    } catch (caught) {
      dispatch(pushToast({ message: errorMessage(caught), tone: 'error' }));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    try {
      await api.deleteProject(deleteTarget.id);
      setProjects((current) => current.filter((project) => project.id !== deleteTarget.id));
      dispatch(pushToast({ message: `Deleted “${deleteTarget.title}”.`, tone: 'info' }));
      setDeleteTarget(null);
    } catch (caught) {
      dispatch(pushToast({ message: errorMessage(caught), tone: 'error' }));
    } finally {
      setBusyId(null);
    }
  };

  const newProjectButton = (
    <Button
      variant="primary"
      icon={<Plus className="size-4" />}
      loading={creating}
      onClick={() => void createProject()}
    >
      New project
    </Button>
  );

  return (
    <div className="pf-page mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="pf-rise flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Projects</h1>
          <div className="mt-2">
            <GitHubStatus />
          </div>
        </div>
        <div className="flex gap-2">
          <LinkButton to="/templates" variant="secondary">
            Start from a template
          </LinkButton>
          {newProjectButton}
        </div>
      </div>

      {status === 'ready' && projects.length > 0 && (
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-faint"
              aria-hidden
            />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search projects"
              className="pl-9"
              aria-label="Search projects"
            />
          </div>
          <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Filter by status">
            {filters.map((entry) => (
              <button
                key={entry.id}
                type="button"
                aria-pressed={filter === entry.id}
                onClick={() => setFilter(entry.id)}
                className={cn(
                  'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                  filter === entry.id
                    ? 'bg-wash font-medium text-ink'
                    : 'text-muted hover:text-ink',
                )}
              >
                {entry.label}
                <span className="tabular-nums text-xs text-faint">{counts[entry.id]}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-4">
        {status === 'loading' && (
          <div className="mt-4 divide-y divide-line rounded-lg border border-line" aria-busy>
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="flex items-center gap-4 px-4 py-4">
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-3.5 w-48" />
                  <Skeleton className="h-3 w-32" />
                </div>
                <Skeleton className="h-8 w-24" />
              </div>
            ))}
          </div>
        )}

        {status === 'error' && (
          <Alert
            tone="danger"
            title="Projects couldn’t be loaded"
            className="mt-4"
            action={
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw className="size-3.5" />}
                onClick={() => void load()}
              >
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        {status === 'ready' && projects.length === 0 && (
          <EmptyState
            className="pf-rise mt-4"
            title="Create your first profile README"
            description="Start from a blank project or a template. Every section can be changed later, and the Markdown is yours to export."
            action={
              <>
                {newProjectButton}
                <LinkButton to="/templates" variant="secondary">
                  Browse templates
                </LinkButton>
              </>
            }
          />
        )}

        {status === 'ready' && projects.length > 0 && filtered.length === 0 && (
          <div className="rounded-lg border border-dashed border-line-strong px-4 py-10 text-center">
            <p className="text-sm text-muted">
              No projects match {query ? <>“{query}”</> : 'this filter'}.
            </p>
            <Button
              size="sm"
              variant="ghost"
              className="mt-2"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
            >
              Clear filters
            </Button>
          </div>
        )}

        {status === 'ready' && filtered.length > 0 && (
          <div className="pf-rise overflow-hidden rounded-lg border border-line">
            <div
              className="hidden grid-cols-[minmax(0,1fr)_140px_90px_120px_104px] gap-x-4 border-b border-line bg-subtle px-4 py-2 text-xs font-medium text-muted md:grid"
              aria-hidden
            >
              <span>Name</span>
              <span>Status</span>
              <span>Sections</span>
              <span>Last edited</span>
              <span />
            </div>
            <ul className="pf-stagger divide-y divide-line">
              {filtered.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  busy={busyId === project.id}
                  onDuplicate={() => void duplicate(project)}
                  onDelete={() => setDeleteTarget(project)}
                />
              ))}
            </ul>
          </div>
        )}
      </div>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete project?"
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={busyId === deleteTarget?.id}
              onClick={() => void confirmDelete()}
            >
              Delete project
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">
          <span className="font-medium text-ink">“{deleteTarget?.title}”</span> and its saved
          versions will be removed from Identity. This can’t be undone. A README already published
          to GitHub is not touched.
        </p>
      </Modal>
    </div>
  );
}
