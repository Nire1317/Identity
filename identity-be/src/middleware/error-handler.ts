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

/**
 * The single place errors become responses. Handlers just throw; expected failures (4xx)
 * are logged by the request logger as warnings, and server faults are attached to the
 * response so the request log line carries the stack trace.
 */
export const errorHandler: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const { status, body } = toErrorResponse(error);
  if (status >= 500) res.err = error instanceof Error ? error : new Error(String(error));

  res.status(status).json(body);
};
