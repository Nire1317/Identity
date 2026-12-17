import { Suspense, lazy, useEffect, useRef } from 'react';
import { Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { AppShell } from './components/layout/AppShell';
import { RequireAuth } from './components/layout/RequireAuth';
import { LoadingState } from './components/ui/Feedback';
import { Toaster } from './components/ui/Toaster';
import { useAppDispatch, useAppSelector } from './store/hooks';
import { bootstrapSession } from './store/authSlice';
import { pushToast } from './store/toastSlice';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SignInPage } from './pages/SignInPage';

// The builder pulls in dnd-kit and the markdown engine; keep it out of the landing bundle.
const BuilderPage = lazy(() =>
  import('./pages/BuilderPage').then((module) => ({ default: module.BuilderPage })),
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);
const ConnectGitHubPage = lazy(() =>
  import('./pages/ConnectGitHubPage').then((module) => ({ default: module.ConnectGitHubPage })),
);
const TemplatesPage = lazy(() =>
  import('./pages/TemplatesPage').then((module) => ({ default: module.TemplatesPage })),
);

/**
 * Reads the parameters the API adds after OAuth (`authError`, `connected`) once, reports
 * them, and clears them from the URL without leaving the current page.
 */
function AuthNotice() {
  const [params] = useSearchParams();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const handled = useRef(false);

  useEffect(() => {
    if (handled.current) return;
    const authError = params.get('authError');
    const connected = params.get('connected');
    if (!authError && !connected) return;
    handled.current = true;

    const next = new URLSearchParams(params);
    next.delete('authError');
    next.delete('connected');
    const query = next.toString();

    if (authError) {
      // The sign-in page explains the failure inline and offers to try again.
      navigate('/signin', { replace: true, state: { authError } });
      return;
    }

    dispatch(pushToast({ message: 'GitHub connected.', tone: 'success' }));
    navigate({ pathname: location.pathname, search: query ? `?${query}` : '' }, { replace: true });
  }, [params, location.pathname, dispatch, navigate]);

  return null;
}

export function App() {
  const dispatch = useAppDispatch();
  const status = useAppSelector((state) => state.auth.status);

  useEffect(() => {
    if (status === 'idle') void dispatch(bootstrapSession());
  }, [dispatch, status]);

  return (
    <>
      <AuthNotice />
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<LandingPage />} />
          <Route path="signin" element={<SignInPage />} />
          <Route
            path="connect/github"
            element={
              <Suspense fallback={<LoadingState label="Loading…" />}>
                <ConnectGitHubPage />
              </Suspense>
            }
          />
          <Route
            path="templates"
            element={
              <Suspense fallback={<LoadingState label="Loading…" />}>
                <TemplatesPage />
              </Suspense>
            }
          />
          <Route
            path="dashboard"
            element={
              <RequireAuth>
                <Suspense fallback={<LoadingState label="Loading…" />}>
                  <DashboardPage />
                </Suspense>
              </RequireAuth>
            }
          />
          <Route
            path="builder/:id"
            element={
              <RequireAuth>
                <Suspense fallback={<LoadingState label="Loading the builder…" />}>
                  <BuilderPage />
                </Suspense>
              </RequireAuth>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
      <Toaster />
    </>
  );
}
