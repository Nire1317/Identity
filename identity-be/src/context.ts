import type { Sequelize } from 'sequelize';
import type { AppConfig } from './config';
import type { Logger } from './config/logger';
import type { ModelBundle } from './models';
import type { TokenCipher } from './utils/crypto';
import type { SequelizeSessionStore } from './utils/session-store';

/** Dependencies shared by every router, controller and service. */
export interface AppContext {
  config: AppConfig;
  sequelize: Sequelize;
  models: ModelBundle;
  cipher: TokenCipher;
  logger: Logger;
}

export interface CreateAppInput {
  config: AppConfig;
  sequelize: Sequelize;
  models: ModelBundle;
  /** Defaults to a logger built from `config`. */
  logger?: Logger;
  /** Defaults to a store over `models.SessionRecord`; pass one to manage it (e.g. pruning). */
  sessionStore?: SequelizeSessionStore;
}
