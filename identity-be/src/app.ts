import express, { type Express } from 'express';
import session from 'express-session';
import cors from 'cors';
import helmet from 'helmet';
import type { CreateAppInput } from './context';
import { createTokenCipher } from './utils/crypto';
import { SequelizeSessionStore } from './utils/session-store';
import { attachUser } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { createAuthRouter } from './routes/auth';
import { createGitHubRouter } from './routes/github';
import { createHealthRouter } from './routes/health';
import { createProjectsRouter } from './routes/projects';
import { createTemplatesRouter } from './routes/templates';

/**
 * Build the Express application. Kept free of `listen()` and process-level concerns so
 * integration tests can mount the same app with a temporary database.
 */
export function createApp(input: CreateAppInput): Express {
  const { config } = input;
  const context = {
    ...input,
    cipher: createTokenCipher(config.tokenEncryptionKey),
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: config.webOrigin,
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestLogger(!config.isTest));

  const sessionStore = new SequelizeSessionStore(input.models.SessionRecord);
  app.use(
    session({
      name: config.session.cookieName,
      secret: config.session.secret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      proxy: config.trustProxy,
      cookie: {
        httpOnly: true,
        sameSite: config.session.sameSite,
        secure: config.session.secure,
        maxAge: config.session.maxAgeMs,
        path: '/',
      },
    }),
  );

  // Health checks stay in front of the user lookup so uptime pings do not hit the DB twice.
  app.use('/api/health', createHealthRouter(context));
  app.use('/api', attachUser(context));
  app.use('/api/auth', createAuthRouter(context));
  app.use('/api/projects', createProjectsRouter(context));
  app.use('/api/templates', createTemplatesRouter(context));
  app.use('/api/github', createGitHubRouter(context));
  app.use('/api', notFoundHandler);
  app.use(errorHandler);

  app.locals.sessionStore = sessionStore;
  app.locals.context = context;

  if (config.session.sameSite === 'none' && !config.session.secure) {
    console.warn(
      '[api] SESSION_COOKIE_SAMESITE=none requires secure cookies; browsers will reject them over HTTP.',
    );
  }

  return app;
}
