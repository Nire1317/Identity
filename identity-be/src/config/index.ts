import process from 'node:process';
import { z } from 'zod';

export const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];

export interface GitHubAppConfig {
  clientId: string;
  clientSecret: string;
  callbackUrl: string;
  scopes: string[];
  configured: boolean;
}

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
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
  logLevel: LogLevel;
  /** Human-readable logs (pino-pretty) instead of one JSON object per line. */
  logPretty: boolean;
}

const DEV_SESSION_SECRET = 'profileforge-dev-session-secret-change-me-in-production';
const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const MIN_SECRET_LENGTH = 32;

// `.env` files often contain `KEY =` with no value: treat blank as "not set" so defaults apply.
const blankToUndefined = (value: unknown) => {
  if (typeof value !== 'string') return value;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
};

const optionalString = z.preprocess(blankToUndefined, z.string().optional());

const optionalUrl = z.preprocess(
  blankToUndefined,
  z
    .string()
    .url()
    .transform((value) => value.replace(/\/+$/, ''))
    .optional(),
);

const TRUE_VALUES = ['1', 'true', 'yes', 'on'];
const FALSE_VALUES = ['0', 'false', 'no', 'off'];
const optionalFlag = z.preprocess(
  (value) =>
    typeof blankToUndefined(value) === 'string' ? String(value).trim().toLowerCase() : undefined,
  z
    .enum([...TRUE_VALUES, ...FALSE_VALUES] as [string, ...string[]], {
      message: `expected one of ${[...TRUE_VALUES, ...FALSE_VALUES].join(', ')}`,
    })
    .transform((value) => TRUE_VALUES.includes(value))
    .optional(),
);

const lowercaseEnum = <const T extends readonly [string, ...string[]]>(values: T) =>
  z.preprocess(
    (value) =>
      typeof blankToUndefined(value) === 'string' ? String(value).trim().toLowerCase() : undefined,
    z.enum(values).optional(),
  );

const envSchema = z.object({
  NODE_ENV: lowercaseEnum(['development', 'production', 'test']),
  PORT: z.preprocess(blankToUndefined, z.coerce.number().int().min(1).max(65_535).optional()),
  WEB_ORIGIN: optionalUrl,
  API_PUBLIC_URL: optionalUrl,
  TRUST_PROXY: optionalFlag,

  SESSION_SECRET: optionalString,
  SESSION_COOKIE_NAME: optionalString,
  SESSION_COOKIE_SECURE: optionalFlag,
  SESSION_COOKIE_SAMESITE: lowercaseEnum(['lax', 'strict', 'none']),
  TOKEN_ENCRYPTION_KEY: optionalString,

  DATABASE_URL: optionalString,
  DB_SSL: optionalFlag,
  SQLITE_STORAGE: optionalString,

  GITHUB_CLIENT_ID: optionalString,
  GITHUB_CLIENT_SECRET: optionalString,
  GITHUB_CALLBACK_URL: optionalUrl,

  DEV_AUTH_ENABLED: optionalFlag,
  RUN_MIGRATIONS_ON_START: optionalFlag,
  RUN_SEED_ON_START: optionalFlag,
  LOG_LEVEL: lowercaseEnum([...LOG_LEVELS]),
  LOG_PRETTY: optionalFlag,
});

export class ConfigError extends Error {
  constructor(public readonly issues: string[]) {
    super(
      `Invalid environment configuration:\n${issues.map((issue) => `  - ${issue}`).join('\n')}`,
    );
    this.name = 'ConfigError';
  }
}

/**
 * Environment configuration is parsed and validated once at startup; every problem is
 * reported together. Production refuses to boot without a strong session secret so tokens
 * are never protected by a default key.
 */
export function loadConfig(rawEnv: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    throw new ConfigError(
      parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
    );
  }
  const env = parsed.data;

  const nodeEnv = env.NODE_ENV ?? 'development';
  const isProduction = nodeEnv === 'production';
  const isTest = nodeEnv === 'test';
  const port = env.PORT ?? 4000;
  const webOrigin = env.WEB_ORIGIN ?? 'http://localhost:5173';
  const apiPublicUrl = env.API_PUBLIC_URL ?? `http://localhost:${port}`;

  const secret = env.SESSION_SECRET ?? DEV_SESSION_SECRET;
  if (isProduction && (env.SESSION_SECRET?.length ?? 0) < MIN_SECRET_LENGTH) {
    throw new ConfigError([
      `SESSION_SECRET: required in production (minimum ${MIN_SECRET_LENGTH} characters)`,
    ]);
  }

  const database: AppConfig['database'] = env.DATABASE_URL
    ? {
        dialect: 'postgres',
        url: env.DATABASE_URL,
        ssl: env.DB_SSL ?? !/localhost|127\.0\.0\.1|::1/.test(env.DATABASE_URL),
      }
    : { dialect: 'sqlite', storage: env.SQLITE_STORAGE ?? './data/profileforge.sqlite' };

  const clientId = env.GITHUB_CLIENT_ID ?? '';
  const clientSecret = env.GITHUB_CLIENT_SECRET ?? '';

  return {
    nodeEnv,
    isProduction,
    isTest,
    port,
    webOrigin,
    apiPublicUrl,
    trustProxy: env.TRUST_PROXY ?? isProduction,
    session: {
      secret,
      cookieName: env.SESSION_COOKIE_NAME ?? 'pf.sid',
      secure: env.SESSION_COOKIE_SECURE ?? isProduction,
      sameSite: env.SESSION_COOKIE_SAMESITE ?? 'lax',
      maxAgeMs: SESSION_MAX_AGE_MS,
    },
    database,
    github: {
      clientId,
      clientSecret,
      callbackUrl: env.GITHUB_CALLBACK_URL ?? `${apiPublicUrl}/api/auth/github/callback`,
      scopes: ['read:user', 'user:email', 'public_repo'],
      configured: Boolean(clientId && clientSecret),
    },
    tokenEncryptionKey: env.TOKEN_ENCRYPTION_KEY ?? secret,
    devAuthEnabled: !isProduction && (env.DEV_AUTH_ENABLED ?? true),
    runMigrationsOnStart: env.RUN_MIGRATIONS_ON_START ?? true,
    runSeedOnStart: env.RUN_SEED_ON_START ?? true,
    logLevel: env.LOG_LEVEL ?? (isTest ? 'silent' : isProduction ? 'info' : 'debug'),
    logPretty: env.LOG_PRETTY ?? !isProduction,
  };
}
