import { Router } from 'express';
import type { AppContext } from '../context';
import { attachUser } from '../middleware/auth';
import { notFoundHandler } from '../middleware/error-handler';
import { createAuthRouter } from './auth';
import { createGitHubRouter } from './github';
import { createHealthRouter } from './health';
import { createProjectsRouter } from './projects';
import { createTemplatesRouter } from './templates';

/** Every `/api` route. Unknown paths under `/api` get the JSON 404 envelope. */
export function createApiRouter(context: AppContext): Router {
  const router = Router();

  // Health checks stay in front of the user lookup so uptime pings do not hit the DB twice.
  router.use('/health', createHealthRouter(context));
  router.use(attachUser(context));

  router.use('/auth', createAuthRouter(context));
  router.use('/projects', createProjectsRouter(context));
  router.use('/templates', createTemplatesRouter(context));
  router.use('/github', createGitHubRouter(context));

  router.use(notFoundHandler);
  return router;
}
