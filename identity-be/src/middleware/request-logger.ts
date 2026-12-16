import type { RequestHandler } from 'express';

/** Minimal structured request log; deliberately avoids logging bodies or headers. */
export function requestLogger(enabled: boolean): RequestHandler {
  if (!enabled) return (_req, _res, next) => next();
  return (req, res, next) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - startedAt;
      const line = `[api] ${req.method} ${req.originalUrl} ${res.statusCode} ${duration}ms`;
      if (res.statusCode >= 500) console.error(line);
      else if (res.statusCode >= 400) console.warn(line);
      else console.log(line);
    });
    next();
  };
}
