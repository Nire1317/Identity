import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, Github, Loader2, RefreshCw, Upload } from 'lucide-react';
import type { PublishPreviewDTO, PublishResultDTO } from '@profileforge/shared';
import { api, ApiRequestError, errorMessage } from '../../lib/api';
import { AnchorButton, Button } from '../../components/ui/Button';
import { Alert, LoadingState } from '../../components/ui/Feedback';
import { Modal } from '../../components/ui/Modal';
import { Field, Input } from '../../components/ui/Inputs';

type Stage = 'loading' | 'ready' | 'publishing' | 'done' | 'error';

interface PublishError {
  code: string;
  message: string;
  createUrl?: string;
  requiresConnection?: boolean;
}

function parseError(error: unknown): PublishError {
  if (error instanceof ApiRequestError) {
    const details = error.detailRecord;
    return {
      code: error.code,
      message: error.message,
      createUrl: typeof details.createUrl === 'string' ? details.createUrl : undefined,
      requiresConnection:
        error.code === 'GITHUB_NOT_CONNECTED' ||
        error.code === 'GITHUB_RECONNECT_REQUIRED' ||
        error.code === 'GITHUB_UNAUTHORIZED',
    };
  }
  return { code: 'UNKNOWN', message: errorMessage(error) };
}

function TargetRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 px-3.5 py-2.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="min-w-0 truncate font-mono text-xs text-ink">{children}</dd>
    </div>
  );
}

export function PublishDialog({
  open,
  onClose,
  projectId,
  onPublished,
  githubConfigured,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onPublished: (result: PublishResultDTO) => void;
  githubConfigured: boolean;
  onNotify: (message: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [stage, setStage] = useState<Stage>('loading');
  const [preview, setPreview] = useState<PublishPreviewDTO | null>(null);
  const [result, setResult] = useState<PublishResultDTO | null>(null);
  const [error, setError] = useState<PublishError | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [commitMessage, setCommitMessage] = useState('');

  const loadPreview = useCallback(async () => {
    setStage('loading');
    setError(null);
    setConfirmed(false);
    try {
      const response = await api.previewPublish(projectId);
      setPreview(response.preview);
      setStage('ready');
    } catch (caught) {
      setError(parseError(caught));
      setStage('error');
    }
  }, [projectId]);

  useEffect(() => {
    if (!open) return;
    setResult(null);
    setCommitMessage('');
    void loadPreview();
  }, [open, loadPreview]);

  const publish = async () => {
    if (!preview) return;
    setStage('publishing');
    setError(null);
    try {
      const response = await api.publish({
        projectId,
        confirmOverwrite: preview.existing.exists ? confirmed : false,
        commitMessage: commitMessage.trim() || undefined,
      });
      // Only report success once the API confirms the commit.
      setResult(response.result);
      setStage('done');
      onPublished(response.result);
      onNotify('Your profile README is live on GitHub.', 'success');
    } catch (caught) {
      const parsed = parseError(caught);
      if (parsed.code === 'CONFIRMATION_REQUIRED' || parsed.code === 'GITHUB_CONFLICT') {
        setConfirmed(false);
        setError(parsed);
        setStage('error');
        void loadPreview().then(() => {
          setError(parsed);
        });
        return;
      }
      setError(parsed);
      setStage('error');
    }
  };

  const existing = preview?.existing;
  const assetCount = preview?.assets.length ?? 0;
  const repoFullName = preview ? `${preview.target.owner}/${preview.target.repo}` : '';
  const showForm = (stage === 'ready' || stage === 'publishing') && preview;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={stage === 'done' ? 'README published' : 'Publish to GitHub'}
      description={
        stage === 'done'
          ? undefined
          : 'Check the target and the content. Nothing is written until you confirm.'
      }
      size="lg"
      dismissible={stage !== 'publishing'}
      footer={
        stage === 'done' ? (
          <>
            <Button variant="ghost" onClick={onClose}>
              Close
            </Button>
            {result && (
              <AnchorButton
                href={result.publishedUrl}
                variant="primary"
                icon={<ArrowUpRight className="size-4" />}
              >
                View on GitHub
              </AnchorButton>
            )}
          </>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={stage === 'publishing'}>
              Cancel
            </Button>
            {stage === 'error' && error?.code === 'GITHUB_NOT_CONNECTED' ? (
              githubConfigured ? (
                <AnchorButton
                  href={api.githubLoginUrl()}
                  external={false}
                  variant="primary"
                  icon={<Github className="size-4" />}
                >
                  Connect GitHub
                </AnchorButton>
              ) : null
            ) : (
              <Button
                variant={existing?.exists ? 'danger' : 'primary'}
                icon={<Upload className="size-4" />}
                loading={stage === 'publishing'}
                disabled={
                  stage === 'loading' || !preview || (Boolean(existing?.exists) && !confirmed)
                }
                onClick={() => void publish()}
              >
                {stage === 'publishing'
                  ? 'Publishing…'
                  : existing?.exists
                    ? 'Replace README'
                    : 'Publish README'}
              </Button>
            )}
          </>
        )
      }
    >
      {stage === 'loading' && <LoadingState label="Checking your profile repository…" />}

      {stage !== 'loading' && stage !== 'done' && error && (
        <Alert
          tone="danger"
          title={error.message}
          className="mb-4"
          action={
            error.code === 'GITHUB_CONFLICT' || error.code === 'CONFIRMATION_REQUIRED' ? (
              <Button
                size="sm"
                variant="secondary"
                icon={<RefreshCw className="size-3.5" />}
                onClick={() => void loadPreview()}
              >
                Refresh
              </Button>
            ) : undefined
          }
        >
          {error.createUrl && (
            <a
              href={error.createUrl}
              target="_blank"
              rel="noreferrer noopener"
              className="inline-flex items-center gap-1 font-medium text-ink underline underline-offset-4"
            >
              Create the profile repository on GitHub <ArrowUpRight className="size-3.5" />
            </a>
          )}
          {error.requiresConnection && !githubConfigured && (
            <p>
              This server has no GitHub OAuth app configured, so this session can’t publish. Use
              Export to download the files, or configure GitHub credentials for the API.
            </p>
          )}
        </Alert>
      )}

      {stage === 'done' && result && (
        <div className="space-y-4">
          <Alert tone="success" title={result.updated ? 'README.md updated' : 'README.md created'}>
            Committed to{' '}
            <span className="font-mono text-xs text-ink">
              {result.target.owner}/{result.target.repo}
            </span>{' '}
            on <span className="font-mono text-xs text-ink">{result.target.branch}</span>.
          </Alert>
          <dl className="divide-y divide-line rounded-lg border border-line">
            <TargetRow label="Commit">
              <a
                href={result.commitUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 hover:underline"
              >
                {result.commitSha.slice(0, 10)}
                <ArrowUpRight className="size-3 text-muted" aria-hidden />
              </a>
            </TargetRow>
            <TargetRow label="File">
              {result.target.owner}/{result.target.repo}/{result.target.path}
            </TargetRow>
          </dl>
          <p className="text-xs text-muted">
            GitHub can cache images for a few minutes, so your profile at{' '}
            <span className="font-mono">github.com/{result.target.owner}</span> may take a moment to
            show the new version.
          </p>
        </div>
      )}

      {showForm && (
        <div className="space-y-5">
          <dl className="divide-y divide-line rounded-lg border border-line">
            <TargetRow label="Repository">
              <a
                href={`https://github.com/${repoFullName}`}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:underline"
              >
                {repoFullName}
              </a>
            </TargetRow>
            <TargetRow label="Branch">{preview.target.branch}</TargetRow>
            <TargetRow label="File">{preview.target.path}</TargetRow>
            <TargetRow label="Images">
              {assetCount === 0
                ? 'none'
                : `${assetCount} SVG file${assetCount === 1 ? '' : 's'} → ${preview.assetsBaseUrl.replace('https://raw.githubusercontent.com/', '')}`}
            </TargetRow>
          </dl>

          {existing?.exists ? (
            <Alert tone="warning" title="This repository already has a README.md">
              <p>Publishing replaces it, so it’s only written after you confirm below.</p>
              {preview.existingPreview && (
                <details className="mt-2">
                  <summary className="cursor-pointer text-xs font-medium text-ink">
                    Show the current README
                  </summary>
                  <pre className="pf-scroll mt-2 max-h-40 overflow-auto whitespace-pre-wrap rounded-md border border-line bg-canvas p-2.5 font-mono text-2xs text-muted">
                    {preview.existingPreview}
                  </pre>
                </details>
              )}
              <label className="mt-3 flex cursor-pointer items-start gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => setConfirmed(event.target.checked)}
                  disabled={stage === 'publishing'}
                  className="mt-0.5 size-4 shrink-0 accent-ink"
                />
                Replace the existing README.md in {repoFullName}
              </label>
            </Alert>
          ) : (
            <Alert title="README.md will be created">
              {repoFullName} doesn’t have a README yet. A new file is added in a single commit.
            </Alert>
          )}

          {preview.warnings.length > 0 && (
            <ul className="space-y-1">
              {preview.warnings.map((warning) => (
                <li key={warning} className="text-xs text-muted">
                  <span className="text-warning">Warning:</span> {warning}
                </li>
              ))}
            </ul>
          )}

          <Field label="Commit message" hint="Optional." htmlFor="commit-message">
            <Input
              id="commit-message"
              value={commitMessage}
              maxLength={180}
              disabled={stage === 'publishing'}
              placeholder="docs: update profile README with Identity"
              onChange={(event) => setCommitMessage(event.target.value)}
            />
          </Field>

          <details className="rounded-lg border border-line">
            <summary className="cursor-pointer px-3.5 py-2.5 text-sm text-muted hover:text-ink">
              Review the Markdown ({preview.markdown.length.toLocaleString()} characters)
            </summary>
            <pre className="pf-scroll max-h-56 overflow-auto border-t border-line p-3.5 font-mono text-2xs leading-relaxed text-ink">
              <code>{preview.markdown}</code>
            </pre>
          </details>

          {stage === 'publishing' && (
            <p className="flex items-center gap-2 text-sm text-muted" role="status">
              <Loader2 className="size-4 animate-spin" aria-hidden />
              Writing{' '}
              {assetCount > 0 ? `${assetCount} image${assetCount === 1 ? '' : 's'} and ` : ''}
              README.md to {repoFullName}…
            </p>
          )}
        </div>
      )}

      {stage === 'error' && !preview && !(error?.requiresConnection && !githubConfigured) && (
        <Button
          variant="secondary"
          icon={<RefreshCw className="size-4" />}
          onClick={() => void loadPreview()}
        >
          Try again
        </Button>
      )}
    </Modal>
  );
}
