import express, { type Express } from 'express';
import session from 'express-session';
import cors from 'cors';
import helmet from 'helmet';
import type { AppContext, CreateAppInput } from './context';
import { createLogger } from './config/logger';
import { createTokenCipher } from './utils/crypto';
import { SequelizeSessionStore } from './utils/session-store';
import { errorHandler } from './middleware/error-handler';
import { requestLogger } from './middleware/request-logger';
import { createApiRouter } from './routes';

/**
 * Build the Express application. Kept free of `listen()` and process-level concerns so
 * integration tests can mount the same app with a temporary database.
 */
export function createApp(input: CreateAppInput): Express {
  const { config, sequelize, models } = input;
  const context: AppContext = {
    config,
    sequelize,
    models,
    logger: input.logger ?? createLogger(config),
    cipher: createTokenCipher(config.tokenEncryptionKey),
  };

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy ? 1 : false);

  app.use(requestLogger(context.logger));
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
      exposedHeaders: ['X-Request-Id'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(
    session({
      name: config.session.cookieName,
      secret: config.session.secret,
      store: input.sessionStore ?? new SequelizeSessionStore(models.SessionRecord),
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

  app.use('/api', createApiRouter(context));
  app.use(errorHandler);

  if (config.session.sameSite === 'none' && !config.session.secure) {
    context.logger.warn(
      'SESSION_COOKIE_SAMESITE=none requires secure cookies; browsers will reject them over HTTP.',
    );
  }

  return app;
}
