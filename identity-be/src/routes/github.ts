import { Router } from 'express';
import type { AppContext } from '../context';
import { createGitHubControllers } from '../controllers/github';
import { requireAuth, requireGitHubUser } from '../middleware/auth';
import { createRateLimiter } from '../middleware/rate-limit';

export function createGitHubRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createGitHubControllers(context);
  const publishLimiter = createRateLimiter(context, {
    limit: 30,
    message: 'Too many publish attempts.',
  });

  router.use(requireAuth, requireGitHubUser);

  router.get('/repos', controllers.listRepos);
  router.get('/profile-repo', controllers.getProfileRepo);
  router.post('/publish/preview', publishLimiter, controllers.previewPublishHandler);
  router.post('/publish', publishLimiter, controllers.publishHandler);

  return router;
}
