import { useEffect, useState, type CSSProperties } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Check, Github, RefreshCw, TerminalSquare } from 'lucide-react';
import { api, errorMessage } from '../lib/api';
import { SITE } from '../lib/site';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { bootstrapSession, signInWithDev } from '../store/authSlice';
import { pushToast } from '../store/toastSlice';
import { Accent } from '../components/Accent';
import { LogoMark } from '../components/Brand';
import { PolyField } from '../features/landing/PolyField';
import { Button } from '../components/ui/Button';
import { Alert, LoadingState } from '../components/ui/Feedback';

interface SignInState {
  from?: string;
  authError?: string;
}

export function SignInPage() {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const state = (location.state ?? {}) as SignInState;
  const { status, user, githubOAuthConfigured, devAuthEnabled, signingIn, error } = useAppSelector(
    (root) => root.auth,
  );

  const [redirecting, setRedirecting] = useState(false);
  const [devError, setDevError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);
  const destination = state.from && state.from !== '/signin' ? state.from : '/dashboard';

  // An OAuth error while already signed in (e.g. connecting GitHub) is reported as a toast.
  useEffect(() => {
    if (user && state.authError) {
      dispatch(
        pushToast({ message: 'GitHub did not connect.', detail: state.authError, tone: 'error' }),
      );
    }
  }, [user, state.authError, dispatch]);

  if (user) return <Navigate to={destination} replace />;

  if (status === 'idle' || status === 'loading') {
    return <LoadingState label="Checking your session…" className="min-h-[60vh]" />;
  }

  const startGitHub = () => {
    setRedirecting(true);
    window.location.href = api.githubLoginUrl();
  };

  const startDemo = async () => {
    setDevError(null);
    try {
      await dispatch(signInWithDev()).unwrap();
      dispatch(pushToast({ message: 'Signed in with a local demo session.', tone: 'success' }));
    } catch (caught) {
      setDevError(errorMessage(caught));
    }
  };

  const retry = async () => {
    setRetrying(true);
    await dispatch(bootstrapSession());
    setRetrying(false);
  };

  const apiUnavailable = status === 'error';

  return (
    <div className="pf-page grid min-h-full lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="flex items-start justify-center px-4 py-12 sm:items-center sm:py-16">
        <div className="pf-rise w-full max-w-sm">
          <LogoMark className="size-9" />
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-ink">
            Sign in to {SITE.name}
          </h1>
          <p className="mt-1.5 text-sm text-muted">
            Use your GitHub account to save profile projects and publish your README.
          </p>

          <div className="mt-7 space-y-3">
            {state.authError && (
              <Alert tone="danger" title="GitHub sign-in didn’t complete">
                {state.authError} Try again, or check that the OAuth app’s callback URL matches this
                server.
              </Alert>
            )}

            {apiUnavailable ? (
              <Alert
                tone="danger"
                title={`Can’t reach the ${SITE.name} API`}
                action={
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={retrying}
                    icon={<RefreshCw className="size-3.5" />}
                    onClick={() => void retry()}
                  >
                    Retry
                  </Button>
                }
              >
                {error ?? 'The server did not respond.'} Make sure the API is running.
              </Alert>
            ) : (
              <>
                {githubOAuthConfigured && (
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={redirecting}
                    icon={<Github className="size-4" />}
                    onClick={startGitHub}
                    data-autofocus
                  >
                    Continue with GitHub
                  </Button>
                )}

                {devAuthEnabled && (
                  <Button
                    variant={githubOAuthConfigured ? 'secondary' : 'primary'}
                    size="lg"
                    className="w-full"
                    loading={signingIn}
                    icon={<TerminalSquare className="size-4" />}
                    onClick={() => void startDemo()}
                  >
                    Continue with a demo session
                  </Button>
                )}

                {devError && <Alert tone="danger">{devError}</Alert>}

                {!githubOAuthConfigured && devAuthEnabled && (
                  <p className="text-xs text-muted">
                    GitHub OAuth isn’t configured on this server, so a local demo account is used.
                    You can build and export READMEs; publishing to GitHub needs OAuth credentials.
                  </p>
                )}

                {!githubOAuthConfigured && !devAuthEnabled && (
                  <Alert tone="warning" title="Sign-in isn’t configured on this server">
                    Set <code className="font-mono text-xs">GITHUB_CLIENT_ID</code> and{' '}
                    <code className="font-mono text-xs">GITHUB_CLIENT_SECRET</code> for the API, or
                    enable <code className="font-mono text-xs">DEV_AUTH_ENABLED</code> locally.
                  </Alert>
                )}
              </>
            )}
          </div>

          {githubOAuthConfigured && (
            <p className="mt-6 border-t border-line pt-4 text-xs text-muted">
              {SITE.name} asks for <span className="font-mono">read:user</span>,{' '}
              <span className="font-mono">user:email</span> and{' '}
              <span className="font-mono">public_repo</span>. The repository scope is used to write
              README.md and its images to your profile repository when you publish.
            </p>
          )}

          <p className="mt-6 text-sm text-muted">
            Just looking?{' '}
            <Link
              to="/templates"
              className="font-medium text-ink underline-offset-4 hover:underline"
            >
              Browse templates
            </Link>{' '}
            without an account.
          </p>
        </div>
      </div>

      <SignInArt />
    </div>
  );
}

const ART_POINTS = [
  'Compose sections visually, with a live preview',
  'Plain GitHub-flavoured Markdown out',
  'Asks before it writes to your profile repository',
];

/** Decorative panel beside the form on large screens. */
function SignInArt() {
  return (
    <div className="hidden p-3 lg:block">
      <div className="relative isolate h-full min-h-[560px] overflow-hidden rounded-2xl border border-line bg-subtle">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <PolyField count={30} seed={11} />
        </div>
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-3/5 bg-gradient-to-t from-subtle via-subtle/85 to-transparent"
          aria-hidden
        />
        <div className="absolute inset-x-0 bottom-0 p-10">
          <p
            className="pf-rise text-[44px] font-semibold leading-[1.02] tracking-[-0.03em] text-ink"
            style={{ '--pf-delay': '150ms' } as CSSProperties}
          >
            Show the developer
            <br />
            <Accent>behind the code.</Accent>
          </p>
          <ul className="mt-6 space-y-2">
            {ART_POINTS.map((point, index) => (
              <li
                key={point}
                className="pf-rise flex items-center gap-2.5 text-sm text-muted"
                style={{ '--pf-delay': `${280 + index * 80}ms` } as CSSProperties}
              >
                <Check className="size-4 text-ink" aria-hidden />
                {point}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
