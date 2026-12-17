import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { API_ERROR_CODES } from '@profileforge/shared';
import type { AppContext } from '../context';
import { createAuthControllers } from '../controllers/auth';
import { requireAuth } from '../middleware/auth';

export function createAuthRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createAuthControllers(context);

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 60,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => context.config.isTest,
    message: {
      error: { code: API_ERROR_CODES.rateLimited, message: 'Too many sign-in attempts.' },
    },
  });

  router.get('/session', controllers.getSession);
  router.get('/github', loginLimiter, controllers.startGitHubAuth);
  router.get('/github/callback', loginLimiter, controllers.handleGitHubCallback);
  router.get('/github/pending', controllers.getPendingGitHub);
  router.post('/github/confirm', loginLimiter, controllers.confirmGitHub);
  router.post('/github/cancel', controllers.cancelGitHub);
  router.post('/logout', controllers.logout);
  router.delete('/github', requireAuth, controllers.disconnectGitHub);
  router.post('/dev', controllers.devSignIn);

  return router;
}
