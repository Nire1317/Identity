import type { Request, Response } from 'express';
import type { AppContext } from '../context';
import { asyncHandler } from '../utils/async-handler';
import { version } from '../../package.json';

export function createHealthControllers(context: AppContext) {
  // desc: report API and database health
  // method: GET
  // route: /api/health
  // access: Public
  const getHealth = asyncHandler(async (_req: Request, res: Response) => {
    const database = await context.sequelize
      .authenticate()
      .then(() => true)
      .catch(() => false);

    return res.status(database ? 200 : 503).json({
      status: database ? 'ok' : 'degraded',
      database: database ? 'up' : 'down',
      version,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return { getHealth };
}
