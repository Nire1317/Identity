import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { signInWithDev } from '../store/authSlice';
import { pushToast } from '../store/toastSlice';
import { errorMessage } from './api';

/**
 * Sign-in has a single entry point. When a GitHub OAuth app is configured it is always
 * preferred; the demo session only exists for local development without credentials.
 */
export function useSignIn(redirectTo?: string) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { githubOAuthConfigured, devAuthEnabled, signingIn, user } = useAppSelector(
    (state) => state.auth,
  );

  const signIn = useCallback(async () => {
    if (githubOAuthConfigured) {
      window.location.href = api.githubLoginUrl();
      return;
    }
    if (devAuthEnabled) {
      try {
        await dispatch(signInWithDev()).unwrap();
        dispatch(pushToast({ message: 'Signed in with a local demo session.', tone: 'success' }));
        if (redirectTo) navigate(redirectTo, { replace: true });
      } catch (error) {
        dispatch(pushToast({ message: errorMessage(error), tone: 'error' }));
      }
      return;
    }
    dispatch(
      pushToast({
        message: 'Sign-in is not configured on this server.',
        detail:
          'Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET, or enable DEV_AUTH_ENABLED locally.',
        tone: 'error',
      }),
    );
  }, [dispatch, githubOAuthConfigured, devAuthEnabled, navigate, redirectTo]);

  return {
    signIn,
    signingIn,
    user,
    githubOAuthConfigured,
    devAuthEnabled,
    canSignIn: githubOAuthConfigured || devAuthEnabled,
  };
}
