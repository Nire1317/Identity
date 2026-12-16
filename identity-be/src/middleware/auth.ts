import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AppContext } from '../context';
import type { User } from '../models';
import { asyncHandler } from '../utils/async-handler';
import { ApiError } from '../utils/errors';

/** Loads the session user (if any) for every API request. Tokens never leave the server. */
export function attachUser(context: AppContext): RequestHandler {
  return asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    const userId = req.session.userId;
    if (!userId) {
      next();
      return;
    }
    const user = await context.models.User.findByPk(userId);
    if (!user) {
      delete req.session.userId;
      next();
      return;
    }
    req.currentUser = user;
    next();
  });
}

export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    next(ApiError.unauthenticated());
    return;
  }
  next();
}

export function requireGitHubUser(req: Request, _res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    next(ApiError.unauthenticated());
    return;
  }
  if (!req.currentUser.accessTokenEnc) {
    next(ApiError.githubNotConnected());
    return;
  }
  next();
}

/** Decrypts the stored GitHub token for a server-side GitHub call. */
export function decryptGitHubToken(context: AppContext, user: User): string {
  if (!user.accessTokenEnc) throw ApiError.githubNotConnected();
  try {
    return context.cipher.decrypt(user.accessTokenEnc);
  } catch {
    throw new ApiError(
      400,
      'GITHUB_RECONNECT_REQUIRED',
      'Your stored GitHub authorization could not be read. Reconnect your GitHub account.',
    );
  }
}

export function currentUser(req: Request): User {
  if (!req.currentUser) throw ApiError.unauthenticated();
  return req.currentUser;
}
