import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Github, ShieldCheck, X } from 'lucide-react';
import type { PendingGitHubConnectionDTO } from '@profileforge/shared';
import { api, ApiRequestError, errorMessage } from '../lib/api';
import { SITE } from '../lib/site';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { confirmGitHubConnection } from '../store/authSlice';
import { pushToast } from '../store/toastSlice';
import { Button, LinkButton } from '../components/ui/Button';
import { Alert, LoadingState } from '../components/ui/Feedback';

const SCOPE_LABELS: Record<string, string> = {
  'read:user': 'Read your public profile',
  'user:email': 'Read your email address',
  public_repo: 'Write README.md and images to your public profile repository',
};

type LoadState =
  | { kind: 'loading' }
  | { kind: 'ready'; pending: PendingGitHubConnectionDTO }
  | { kind: 'missing' }
  | { kind: 'error'; message: string };

/**
 * Shown after GitHub OAuth. The account is linked only when the user confirms it here, so a
 * browser that is already signed in to GitHub cannot connect an account without a deliberate click.
 */
export function ConnectGitHubPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const signedIn = useAppSelector((state) => Boolean(state.auth.user));
  const [load, setLoad] = useState<LoadState>({ kind: 'loading' });
  const [busy, setBusy] = useState<'confirm' | 'cancel' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api
      .getPendingGitHub(controller.signal)
      .then(({ pending }) => setLoad({ kind: 'ready', pending }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiRequestError && error.status === 404) setLoad({ kind: 'missing' });
        else setLoad({ kind: 'error', message: errorMessage(error) });
      });
    return () => controller.abort();
  }, []);

  const confirm = async () => {
    setBusy('confirm');
    setActionError(null);
    try {
      await dispatch(confirmGitHubConnection()).unwrap();
      dispatch(pushToast({ message: 'GitHub connected.', tone: 'success' }));
      navigate('/dashboard', { replace: true });
    } catch (error) {
      setActionError(typeof error === 'string' ? error : errorMessage(error));
      setBusy(null);
    }
  };

  const cancel = async () => {
    setBusy('cancel');
    setActionError(null);
    try {
      await api.cancelGitHub();
    } catch {
      // The pending connection expires on its own; leaving the page is still the right outcome.
    }
    dispatch(pushToast({ message: 'GitHub connection cancelled.', tone: 'info' }));
    navigate(signedIn ? '/dashboard' : '/signin', { replace: true });
  };

  return (
    <div className="pf-page flex min-h-full items-start justify-center px-4 py-12 sm:items-center sm:py-16">
      <div className="pf-rise w-full max-w-md">
        {load.kind === 'loading' && <LoadingState label="Checking the GitHub account…" />}

        {load.kind === 'missing' && (
          <Alert
            tone="warning"
            title="Nothing to confirm"
            action={
              <LinkButton to={signedIn ? '/dashboard' : '/signin'} size="sm" variant="secondary">
                Back
              </LinkButton>
            }
          >
            This request expired or was already used. Start the GitHub connection again.
          </Alert>
        )}

        {load.kind === 'error' && (
          <Alert tone="danger" title={`Can’t reach the ${SITE.name} API`}>
            {load.message}
          </Alert>
        )}

        {load.kind === 'ready' && (
          <PendingCard
            pending={load.pending}
            busy={busy}
            error={actionError}
            onConfirm={() => void confirm()}
            onCancel={() => void cancel()}
          />
        )}
      </div>
    </div>
  );
}

function PendingCard({
  pending,
  busy,
  error,
  onConfirm,
  onCancel,
}: {
  pending: PendingGitHubConnectionDTO;
  busy: 'confirm' | 'cancel' | null;
  error: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const switching = pending.currentLogin !== null && pending.currentLogin !== pending.login;
  const minutesLeft = Math.max(
    1,
    Math.round((new Date(pending.expiresAt).getTime() - Date.now()) / 60_000),
  );

  return (
    <div className="rounded-2xl border border-line bg-surface p-6 shadow-sm">
      <div className="flex items-center gap-2 text-sm font-medium text-muted">
        <ShieldCheck className="size-4 text-ink" aria-hidden />
        Confirm your GitHub account
      </div>

      <div className="mt-5 flex items-center gap-4">
        {pending.avatarUrl ? (
          <img
            src={pending.avatarUrl}
            alt=""
            className="size-14 rounded-full border border-line"
            referrerPolicy="no-referrer"
          />
        ) : (
          <span className="grid size-14 place-items-center rounded-full border border-line bg-subtle">
            <Github className="size-6 text-muted" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          {pending.name && <p className="truncate text-lg font-semibold text-ink">{pending.name}</p>}
          <a
            href={`https://github.com/${pending.login}`}
            target="_blank"
            rel="noreferrer noopener"
            className="font-mono text-sm text-muted hover:text-ink hover:underline"
          >
            @{pending.login}
          </a>
          {pending.email && <p className="truncate text-xs text-muted">{pending.email}</p>}
        </div>
      </div>

      <p className="mt-5 text-sm text-ink">
        Connect this GitHub account to {SITE.name}? If this isn’t you, cancel.
      </p>

      {switching && (
        <Alert tone="warning" className="mt-4" title="This switches accounts">
          You’re signed in as <span className="font-mono">@{pending.currentLogin}</span>.
          Confirming signs you in as <span className="font-mono">@{pending.login}</span> instead.
        </Alert>
      )}

      {pending.scopes.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">
            {SITE.name} will be able to
          </p>
          <ul className="mt-2 space-y-1.5">
            {pending.scopes.map((scope) => (
              <li key={scope} className="flex items-start gap-2 text-sm text-muted">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-faint" aria-hidden />
                <span>
                  {SCOPE_LABELS[scope] ?? scope}{' '}
                  <span className="font-mono text-2xs text-faint">({scope})</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {error && (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      )}

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          variant="secondary"
          loading={busy === 'cancel'}
          disabled={busy !== null}
          icon={<X className="size-4" />}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          loading={busy === 'confirm'}
          disabled={busy !== null}
          icon={<Github className="size-4" />}
          onClick={onConfirm}
          data-autofocus
        >
          Confirm @{pending.login}
        </Button>
      </div>

      <p className="mt-4 text-xs text-faint">
        This request expires in about {minutesLeft} minute{minutesLeft === 1 ? '' : 's'}.
      </p>
    </div>
  );
}
