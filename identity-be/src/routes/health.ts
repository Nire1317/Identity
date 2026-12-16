import { Router } from 'express';
import type { AppContext } from '../context';
import { createHealthControllers } from '../controllers/health';

export function createHealthRouter(context: AppContext): Router {
  const router = Router();
  const controllers = createHealthControllers(context);

  router.get('/', controllers.getHealth);

  return router;
}
