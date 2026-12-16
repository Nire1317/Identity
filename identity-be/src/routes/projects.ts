import { Router } from 'express';
import type { AppContext } from '../context';
import { createProjectControllers } from '../controllers/projects';
import { requireAuth } from '../middleware/auth';

export function createProjectsRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createProjectControllers(context);

  router.use(requireAuth);

  router.get('/', controllers.listProjects);
  router.post('/', controllers.createProject);
  router.get('/:id', controllers.getProject);
  router.patch('/:id', controllers.updateProject);
  router.delete('/:id', controllers.deleteProject);
  router.post('/:id/duplicate', controllers.duplicateProject);
  router.get('/:id/versions', controllers.listVersions);
  router.post('/:id/versions', controllers.createProjectVersion);
  router.post('/:id/versions/:versionId/restore', controllers.restoreVersion);

  return router;
}
