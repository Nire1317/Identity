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
  }
}

export {};
