import rateLimit from 'express-rate-limit';
import { API_ERROR_CODES } from '@profileforge/shared';
import type { AppContext } from '../context';

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;

interface RateLimitOptions {
  /** Requests allowed per client per window. */
  limit: number;
  message: string;
  windowMs?: number;
}

/** Per-IP limiter with the API's error envelope; disabled under test. */
export function createRateLimiter(context: AppContext, options: RateLimitOptions) {
  return rateLimit({
    windowMs: options.windowMs ?? DEFAULT_WINDOW_MS,
    limit: options.limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => context.config.isTest,
    message: { error: { code: API_ERROR_CODES.rateLimited, message: options.message } },
  });
}
