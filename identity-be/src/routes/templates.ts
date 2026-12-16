import { Router } from 'express';
import type { AppContext } from '../context';
import { createTemplateControllers } from '../controllers/templates';

/** Template gallery is public: browsing does not require an account. */
export function createTemplatesRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createTemplateControllers(context);

  router.get('/', controllers.listTemplates);
  router.get('/:slug', controllers.getTemplate);

  return router;
}
