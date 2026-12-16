import { API_ERROR_CODES } from '@profileforge/shared';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  static unauthenticated(message = 'Sign in to continue.'): ApiError {
    return new ApiError(401, API_ERROR_CODES.unauthenticated, message);
  }

  static forbidden(message = 'You do not have access to this resource.'): ApiError {
    return new ApiError(403, API_ERROR_CODES.forbidden, message);
  }

  static notFound(message = 'Not found.'): ApiError {
    return new ApiError(404, API_ERROR_CODES.notFound, message);
  }

  static validation(message: string, details?: unknown): ApiError {
    return new ApiError(422, API_ERROR_CODES.validation, message, details);
  }

  static conflict(message: string, details?: unknown): ApiError {
    return new ApiError(409, API_ERROR_CODES.conflict, message, details);
  }

  static githubNotConnected(): ApiError {
    return new ApiError(
      400,
      API_ERROR_CODES.githubNotConnected,
      'Connect your GitHub account before publishing.',
    );
  }
}
