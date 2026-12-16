import session from 'express-session';
import { Op, type ModelStatic } from 'sequelize';
import type { SessionRecord } from '../models';

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Session data lives in PostgreSQL/SQLite rather than in the signed cookie, so a
 * client can never read or forge the stored user id. The cookie only carries a random sid.
 */
export class SequelizeSessionStore extends session.Store {
  constructor(private readonly sessionModel: ModelStatic<SessionRecord>) {
    super();
  }

  override get(
    sid: string,
    callback: (err: unknown, session?: session.SessionData | null) => void,
  ): void {
    this.sessionModel
      .findOne({ where: { sid } })
      .then((record) => {
        if (!record) return callback(null, null);
        if (record.expiresAt.getTime() <= Date.now()) {
          return this.sessionModel.destroy({ where: { sid } }).then(() => callback(null, null));
        }
        try {
          return callback(null, JSON.parse(record.data) as session.SessionData);
        } catch (error) {
          return callback(error);
        }
      })
      .catch((error: unknown) => callback(error));
  }

  override set(
    sid: string,
    sessionData: session.SessionData,
    callback?: (err?: unknown) => void,
  ): void {
    const expires = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + DEFAULT_TTL_MS);

    this.sessionModel
      .upsert({ sid, data: JSON.stringify(sessionData), expiresAt: expires })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  override destroy(sid: string, callback?: (err?: unknown) => void): void {
    this.sessionModel
      .destroy({ where: { sid } })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  override touch(
    sid: string,
    sessionData: session.SessionData,
    callback?: (err?: unknown) => void,
  ): void {
    const expires = sessionData.cookie?.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + DEFAULT_TTL_MS);
    this.sessionModel
      .update({ expiresAt: expires }, { where: { sid } })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  override clear(callback?: (err?: unknown) => void): void {
    this.sessionModel
      .destroy({ where: {} })
      .then(() => callback?.())
      .catch((error: unknown) => callback?.(error));
  }

  override length(callback: (err: unknown, length?: number) => void): void {
    this.sessionModel
      .count()
      .then((count) => callback(null, count))
      .catch((error: unknown) => callback(error));
  }

  async clearExpired(): Promise<number> {
    return this.sessionModel.destroy({ where: { expiresAt: { [Op.lt]: new Date() } } });
  }
}
