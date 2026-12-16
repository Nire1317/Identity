import type { Request, Response } from 'express';
import type { AppContext } from '../context';
import { asyncHandler } from '../utils/async-handler';
import { logControllerError, toErrorResponse } from '../utils/http';

export function createHealthControllers(context: AppContext) {
  // desc: report API and database health
  // method: GET
  // route: /api/health
  // access: Public
  const getHealth = asyncHandler(async (_req: Request, res: Response) => {
    try {
      const database = await context.sequelize
        .authenticate()
        .then(() => true)
        .catch(() => false);

      return res.status(database ? 200 : 503).json({
        status: database ? 'ok' : 'degraded',
        database: database ? 'up' : 'down',
        version: '0.1.0',
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      logControllerError('GET /api/health', error);
      const { status, body } = toErrorResponse(error);
      return res.status(status).json(body);
    }
  });

  return { getHealth };
}
