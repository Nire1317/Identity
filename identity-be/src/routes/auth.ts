import { Router } from 'express';
import type { AppContext } from '../context';
import { createAuthControllers } from '../controllers/auth';
import { requireAuth } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rate-limit';

export function createAuthRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createAuthControllers(context);
  const loginLimiter = createRateLimiter(context, {
    limit: 60,
    message: 'Too many sign-in attempts.',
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
