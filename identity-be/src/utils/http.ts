import { ZodError } from 'zod';
import { UniqueConstraintError, ValidationError as SequelizeValidationError } from 'sequelize';
import { API_ERROR_CODES, type ApiErrorBody } from '@profileforge/shared';
import { ApiError } from './errors';
import { GitHubApiError } from '../services/github';

export interface ErrorResponse {
  status: number;
  body: ApiErrorBody;
}

function body(code: string, message: string, details?: unknown): ApiErrorBody {
  return { error: { code, message, ...(details === undefined ? {} : { details }) } };
}

/** GitHub reports secondary rate limits as 403, so the code wins over the status. */
function githubStatus(error: GitHubApiError): number {
  if (error.code === 'GITHUB_RATE_LIMITED') return 429;
  if (error.status === 401) return 401;
  if (error.status === 403) return 403;
  if (error.status === 404) return 404;
  if (error.status === 409) return 409;
  if (error.status === 422) return 422;
  if (error.status === 429) return 429;
  return 502;
}

/**
 * Single mapping from thrown values to the API error envelope. Controllers use it in their
 * catch blocks; the global error middleware uses it for anything that escapes a handler.
 */
export function toErrorResponse(error: unknown): ErrorResponse {
  if (error instanceof ApiError) {
    return {
      status: error.status,
      body: body(error.code, error.message, error.details),
    };
  }

  if (error instanceof ZodError) {
    return {
      status: 422,
      body: body(API_ERROR_CODES.validation, 'Request validation failed.', {
        issues: error.issues.map((issue) => ({
          path: issue.path.join('.') || '(root)',
          message: issue.message,
        })),
      }),
    };
  }

  if (error instanceof GitHubApiError) {
    return {
      status: githubStatus(error),
      body: body(
        error.code,
        error.message,
        error.documentationUrl ? { documentationUrl: error.documentationUrl } : undefined,
      ),
    };
  }

  if (error instanceof UniqueConstraintError) {
    return {
      status: 409,
      body: body(API_ERROR_CODES.conflict, 'That record already exists.'),
    };
  }

  if (error instanceof SequelizeValidationError) {
    return {
      status: 422,
      body: body(API_ERROR_CODES.validation, 'The database rejected the provided values.', {
        issues: error.errors.map((item) => item.message),
      }),
    };
  }

  if (error instanceof SyntaxError && 'body' in error) {
    return {
      status: 400,
      body: body(API_ERROR_CODES.validation, 'Request body is not valid JSON.'),
    };
  }

  // Client errors raised by Express middleware (body-parser's 413, 415, ...).
  if (isExposedClientError(error)) {
    return {
      status: error.status,
      body: body(API_ERROR_CODES.validation, error.message),
    };
  }

  return {
    status: 500,
    body: body(API_ERROR_CODES.internal, 'Something went wrong on the server. Please try again.'),
  };
}

/** `http-errors` instances mark messages that are safe to show the client with `expose`. */
function isExposedClientError(error: unknown): error is { status: number; message: string } {
  if (typeof error !== 'object' || error === null) return false;
  const { status, expose, message } = error as Record<string, unknown>;
  return (
    expose === true &&
    typeof status === 'number' &&
    status >= 400 &&
    status < 500 &&
    typeof message === 'string'
  );
}
