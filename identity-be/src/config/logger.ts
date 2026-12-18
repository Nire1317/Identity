import { createRequire } from 'node:module';
import pino, { type Logger, type LoggerOptions } from 'pino';
import type { AppConfig } from '.';

export type { Logger };

/** pino-pretty is a dev dependency: fall back to JSON when it is not installed. */
function prettyAvailable(): boolean {
  try {
    createRequire(__filename).resolve('pino-pretty');
    return true;
  } catch {
    return false;
  }
}

/**
 * One logger for the whole process. Production writes one JSON object per line (for log
 * shippers); development pretty-prints. Credentials are redacted wherever they appear.
 */
export function createLogger(config: Pick<AppConfig, 'logLevel' | 'logPretty'>): Logger {
  const options: LoggerOptions = {
    level: config.logLevel,
    redact: {
      paths: [
        'req.headers.cookie',
        'req.headers.authorization',
        'res.headers["set-cookie"]',
        '*.accessToken',
        '*.token',
      ],
      censor: '[redacted]',
    },
  };

  if (config.logPretty && config.logLevel !== 'silent' && prettyAvailable()) {
    return pino({
      ...options,
      transport: {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:HH:MM:ss',
          // Request lines already carry method, url, status and duration in the message.
          ignore: 'pid,hostname,req,res,reqId,responseTime',
          singleLine: true,
        },
      },
    });
  }

  return pino(options);
}
