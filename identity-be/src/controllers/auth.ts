import { randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import type { PendingGitHubConnectionDTO, SessionDTO } from '@profileforge/shared';
import type { AppContext } from '../context';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/errors';
import {
  buildAuthorizeUrl,
  exchangeOAuthCode,
  fetchAuthenticatedUser,
  fetchPrimaryEmail,
  revokeOAuthToken,
} from '../services/github';

/** How long a GitHub account waits on the confirm page before the user must start again. */
const PENDING_CONNECTION_TTL_MS = 10 * 60 * 1000;
import { toPublicUser } from '../utils/serializers';
import { logControllerError, toErrorResponse } from '../utils/http';

function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.save((error) => (error ? reject(error) : resolve()));
  });
}

function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => (error ? reject(error) : resolve()));
  });
}

function redirectWithError(context: AppContext, res: Response, message: string): void {
  const url = new URL(context.config.webOrigin);
  url.searchParams.set('authError', message);
  res.redirect(url.toString());
}

export function createAuthControllers(context: AppContext) {
  const { models, config, cipher } = context;

  // desc: read the current session (never returns tokens)
  // method: GET
  // route: /api/auth/session
  // access: Public
  const getSession = asyncHandler(async (req: Request, res: Response) => {
    try {
      const body: SessionDTO = {
        authenticated: Boolean(req.currentUser),
        user: req.currentUser ? toPublicUser(req.currentUser) : null,
        githubOAuthConfigured: config.github.configured,
        devAuthEnabled: config.devAuthEnabled,
      };
      return res.status(200).json(body);
    } catch (error) {
      logControllerError('GET /api/auth/session', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: begin the GitHub OAuth authorization flow
  // method: GET
  // route: /api/auth/github
  // access: Public
  const startGitHubAuth = asyncHandler(async (req: Request, res: Response) => {
    try {
      if (!config.github.configured) {
        throw new ApiError(
          503,
          'GITHUB_NOT_CONFIGURED',
          'GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET on the API.',
        );
      }

      const state = randomBytes(24).toString('base64url');
      req.session.oauthState = state;
      await saveSession(req);

      return res.redirect(buildAuthorizeUrl(config.github, state));
    } catch (error) {
      logControllerError('GET /api/auth/github', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: finish the GitHub OAuth flow, store the encrypted token and rotate the session
  // method: GET
  // route: /api/auth/github/callback
  // access: Public
  const handleGitHubCallback = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { code, state, error, error_description: errorDescription } = req.query;
      const expectedState = req.session.oauthState;
      delete req.session.oauthState;

      if (typeof error === 'string') {
        redirectWithError(context, res, errorDescription?.toString() || error);
        return;
      }
      if (!config.github.configured) {
        redirectWithError(context, res, 'GitHub OAuth is not configured on this server.');
        return;
      }
      if (typeof code !== 'string' || typeof state !== 'string' || !expectedState) {
        redirectWithError(context, res, 'The GitHub sign-in response was incomplete.');
        return;
      }
      if (state !== expectedState) {
        redirectWithError(
          context,
          res,
          'The sign-in request expired or was tampered with. Try again.',
        );
        return;
      }

      try {
        const exchanged = await exchangeOAuthCode(config.github, code);
        const profile = await fetchAuthenticatedUser(exchanged.accessToken);
        const email = profile.email ?? (await fetchPrimaryEmail(exchanged.accessToken));

        // Nothing is linked yet: the user confirms this account on the connect page first.
        req.session.pendingGitHub = {
          githubId: String(profile.id),
          login: profile.login,
          name: profile.name,
          email,
          avatarUrl: profile.avatar_url,
          tokenEnc: cipher.encrypt(exchanged.accessToken),
          scopes: exchanged.scopes,
          expiresAt: Date.now() + PENDING_CONNECTION_TTL_MS,
        };
        await saveSession(req);

        return res.redirect(`${config.webOrigin}/connect/github`);
      } catch (error_) {
        redirectWithError(
          context,
          res,
          error_ instanceof Error ? error_.message : 'GitHub sign-in failed.',
        );
        return;
      }
    } catch (error) {
      logControllerError('GET /api/auth/github/callback', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  /** The pending connection in this session, or null (expired ones are dropped). */
  function readPending(req: Request): NonNullable<Request['session']['pendingGitHub']> | null {
    const pending = req.session.pendingGitHub;
    if (!pending) return null;
    if (pending.expiresAt <= Date.now()) {
      delete req.session.pendingGitHub;
      return null;
    }
    return pending;
  }

  const noPendingConnection = () =>
    ApiError.notFound('There is no GitHub account waiting for confirmation. Connect again.');

  // desc: show the GitHub account waiting for confirmation (never returns the token)
  // method: GET
  // route: /api/auth/github/pending
  // access: Public (scoped to the current session)
  const getPendingGitHub = asyncHandler(async (req: Request, res: Response) => {
    try {
      const pending = readPending(req);
      if (!pending) throw noPendingConnection();

      const body: { pending: PendingGitHubConnectionDTO } = {
        pending: {
          login: pending.login,
          name: pending.name ?? '',
          email: pending.email ?? '',
          avatarUrl: pending.avatarUrl,
          scopes: pending.scopes,
          expiresAt: new Date(pending.expiresAt).toISOString(),
          currentLogin: req.currentUser?.login ?? null,
        },
      };
      return res.status(200).json(body);
    } catch (error) {
      logControllerError('GET /api/auth/github/pending', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: link the confirmed GitHub account, store the encrypted token and rotate the session
  // method: POST
  // route: /api/auth/github/confirm
  // access: Public (scoped to the current session)
  const confirmGitHub = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Requiring a JSON body forces a CORS preflight, so other sites cannot confirm for you.
      if ((req.body as { confirm?: unknown } | undefined)?.confirm !== true) {
        throw ApiError.validation('Send { "confirm": true } to link this GitHub account.');
      }
      const pending = readPending(req);
      if (!pending) throw noPendingConnection();

      const now = new Date();
      const profile = {
        login: pending.login,
        name: pending.name,
        email: pending.email,
        avatarUrl: pending.avatarUrl,
        accessTokenEnc: pending.tokenEnc,
        tokenScopes: pending.scopes,
        tokenUpdatedAt: now,
      };

      const [user, created] = await models.User.findOrCreate({
        where: { githubId: pending.githubId },
        defaults: { githubId: pending.githubId, ...profile, connectedAt: now },
      });
      if (!created) await user.update({ ...profile, connectedAt: user.connectedAt ?? now });

      await regenerateSession(req);
      req.session.userId = user.id;
      await saveSession(req);

      const body: SessionDTO = {
        authenticated: true,
        user: toPublicUser(user),
        githubOAuthConfigured: config.github.configured,
        devAuthEnabled: config.devAuthEnabled,
      };
      return res.status(200).json(body);
    } catch (error) {
      logControllerError('POST /api/auth/github/confirm', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: discard the pending GitHub account and revoke its new token
  // method: POST
  // route: /api/auth/github/cancel
  // access: Public (scoped to the current session)
  const cancelGitHub = asyncHandler(async (req: Request, res: Response) => {
    try {
      const pending = req.session.pendingGitHub;
      delete req.session.pendingGitHub;
      await saveSession(req);

      if (pending) {
        let token: string | null = null;
        try {
          token = cipher.decrypt(pending.tokenEnc);
        } catch {
          token = null;
        }
        if (token) await revokeOAuthToken(config.github, token);
      }

      return res.status(200).json({ ok: true });
    } catch (error) {
      logControllerError('POST /api/auth/github/cancel', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: destroy the current session
  // method: POST
  // route: /api/auth/logout
  // access: Public
  const logout = asyncHandler(async (req: Request, res: Response) => {
    try {
      await destroySession(req);
      res.clearCookie(config.session.cookieName, { path: '/' });
      return res.status(200).json({ ok: true });
    } catch (error) {
      logControllerError('POST /api/auth/logout', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: remove the stored GitHub authorization without deleting the account
  // method: DELETE
  // route: /api/auth/github
  // access: Private
  const disconnectGitHub = asyncHandler(async (req: Request, res: Response) => {
    try {
      const user = req.currentUser;
      if (!user) throw ApiError.unauthenticated();

      await user.update({
        accessTokenEnc: null,
        tokenScopes: null,
        tokenUpdatedAt: null,
        connectedAt: null,
      });

      return res.status(200).json({ user: toPublicUser(user) });
    } catch (error) {
      logControllerError('DELETE /api/auth/github', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  // desc: create or reuse a local demo session (development only)
  // method: POST
  // route: /api/auth/dev
  // access: Public (disabled when NODE_ENV=production)
  const devSignIn = asyncHandler(async (req: Request, res: Response) => {
    try {
      if (!config.devAuthEnabled) {
        throw ApiError.notFound('Development sign-in is disabled.');
      }

      const [user] = await models.User.findOrCreate({
        where: { githubId: 'dev-local' },
        defaults: {
          githubId: 'dev-local',
          login: 'demo-developer',
          name: 'Demo Developer',
          email: 'demo@example.com',
          avatarUrl: '',
        },
      });

      await regenerateSession(req);
      req.session.userId = user.id;
      await saveSession(req);

      const body: SessionDTO = {
        authenticated: true,
        user: toPublicUser(user),
        githubOAuthConfigured: config.github.configured,
        devAuthEnabled: config.devAuthEnabled,
      };
      return res.status(200).json(body);
    } catch (error) {
      logControllerError('POST /api/auth/dev', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  return {
    getSession,
    startGitHubAuth,
    handleGitHubCallback,
    getPendingGitHub,
    confirmGitHub,
    cancelGitHub,
    logout,
    disconnectGitHub,
    devSignIn,
  };
}
