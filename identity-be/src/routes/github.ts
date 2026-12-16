import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { API_ERROR_CODES } from '@profileforge/shared';
import type { AppContext } from '../context';
import { createGitHubControllers } from '../controllers/github';
import { requireAuth, requireGitHubUser } from '../middleware/auth';

export function createGitHubRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createGitHubControllers(context);

  router.use(requireAuth);

  const publishLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => context.config.isTest,
    message: {
      error: { code: API_ERROR_CODES.rateLimited, message: 'Too many publish attempts.' },
    },
  });

  router.get('/repos', requireGitHubUser, controllers.listRepos);
  router.get('/profile-repo', requireGitHubUser, controllers.getProfileRepo);
  router.post(
    '/publish/preview',
    requireGitHubUser,
    publishLimiter,
    controllers.previewPublishHandler,
  );
  router.post('/publish', requireGitHubUser, publishLimiter, controllers.publishHandler);

  return router;
}
