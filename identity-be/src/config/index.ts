import process from 'node:process';

export interface GitHubAppConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
  scopes: string[];
  configured: boolean;
}

export interface AppConfig {
  nodeEnv: string;
  isProduction: boolean;
  isTest: boolean;
  port: number;
  webOrigin: string;
  apiPublicUrl: string;
  trustProxy: boolean;
  session: {
    secret: string;
    cookieName: string;
    secure: boolean;
    sameSite: 'lax' | 'none' | 'strict';
    maxAgeMs: number;
  };
  database:
    { dialect: 'postgres'; url: string; ssl: boolean } | { dialect: 'sqlite'; storage: string };
  github: GitHubAppConfig;
  tokenEncryptionKey: string;
  devAuthEnabled: boolean;
  runMigrationsOnStart: boolean;
  runSeedOnStart: boolean;
  logLevel: 'debug' | 'info' | 'warn' | 'error';
}

const DEV_SESSION_SECRET = 'profileforge-dev-session-secret-change-me-in-production';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase());
}

function int(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function trimSlash(value: string): string {
  return value.replace(/\/+$/, '');
}

function parseSameSite(value: string | undefined): 'lax' | 'none' | 'strict' {
  const normalized = value?.trim().toLowerCase();
  return normalized === 'none' || normalized === 'strict' ? normalized : 'lax';
}

/**
 * Environment configuration is validated once at startup. Production refuses to boot
 * without a strong session secret so tokens are never protected by a default key.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV?.trim() || 'development';
  const isProduction = nodeEnv === 'production';
  const port = int(env.PORT, 4000);
  const webOrigin = trimSlash(env.WEB_ORIGIN?.trim() || 'http://localhost:5173');
  const apiPublicUrl = trimSlash(env.API_PUBLIC_URL?.trim() || `http://localhost:${port}`);

  const secret = env.SESSION_SECRET?.trim() || (isProduction ? '' : DEV_SESSION_SECRET);
  if (!secret) {
    throw new Error('SESSION_SECRET is required in production (minimum 32 characters).');
  }
  if (isProduction && secret.length < 32) {
    throw new Error('SESSION_SECRET must be at least 32 characters in production.');
  }

  const databaseUrl = env.DATABASE_URL?.trim() || '';
  const database: AppConfig['database'] = databaseUrl
    ? {
        dialect: 'postgres',
        url: databaseUrl,
        ssl: bool(env.DB_SSL, !/localhost|127\.0\.0\.1|::1/.test(databaseUrl)),
      }
    : {
        dialect: 'sqlite',
        storage: env.SQLITE_STORAGE?.trim() || './data/profileforge.sqlite',
      };

  const clientId = env.GITHUB_CLIENT_ID?.trim() || '';
  const clientSecret = env.GITHUB_CLIENT_SECRET?.trim() || '';

  return {
    nodeEnv,
    isProduction,
    isTest: nodeEnv === 'test',
    port,
    webOrigin,
    apiPublicUrl,
    trustProxy: bool(env.TRUST_PROXY, isProduction),
    session: {
      secret,
      cookieName: env.SESSION_COOKIE_NAME?.trim() || 'pf.sid',
      secure: bool(env.SESSION_COOKIE_SECURE, isProduction),
      sameSite: parseSameSite(env.SESSION_COOKIE_SAMESITE),
      maxAgeMs: SESSION_MAX_AGE_MS,
    },
    database,
    github: {
      clientId,
      clientSecret,
      callbackUrl: env.GITHUB_CALLBACK_URL?.trim() || `${apiPublicUrl}/api/auth/github/callback`,
      scopes: ['read:user', 'user:email', 'public_repo'],
      configured: Boolean(clientId && clientSecret),
    },
    tokenEncryptionKey: env.TOKEN_ENCRYPTION_KEY?.trim() || secret,
    devAuthEnabled: !isProduction && bool(env.DEV_AUTH_ENABLED, nodeEnv !== 'production'),
    runMigrationsOnStart: bool(env.RUN_MIGRATIONS_ON_START, true),
    runSeedOnStart: bool(env.RUN_SEED_ON_START, true),
    logLevel: (env.LOG_LEVEL?.trim() as AppConfig['logLevel']) || (isProduction ? 'info' : 'debug'),
  };
}
