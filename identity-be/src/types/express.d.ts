import type { User } from '../models';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      currentUser?: User;
    }
  }
}

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    oauthState?: string;
    /** GitHub account awaiting the user's confirmation; the token is stored encrypted. */
    pendingGitHub?: {
      githubId: string;
      login: string;
      name: string | null;
      email: string | null;
      avatarUrl: string;
      tokenEnc: string;
      scopes: string[];
      expiresAt: number;
    };
  }
}

export {};
