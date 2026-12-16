import type { ErrorRequestHandler, Request, Response } from 'express';
import { API_ERROR_CODES } from '@profileforge/shared';
import { toErrorResponse } from '../utils/http';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: {
      code: API_ERROR_CODES.notFound,
      message: `No route matches ${req.method} ${req.originalUrl}.`,
    },
  });
}

export const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (res.headersSent) return;

  const { status, body } = toErrorResponse(error);
  if (status >= 500) console.error('[api] unhandled error:', error);

  res.status(status).json(body);
};
