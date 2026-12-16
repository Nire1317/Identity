import type { Sequelize } from 'sequelize';
import type { AppConfig } from './config';
import type { ModelBundle } from './models';
import type { TokenCipher } from './utils/crypto';

export interface AppContext {
  config: AppConfig;
  sequelize: Sequelize;
  models: ModelBundle;
  cipher: TokenCipher;
}

export interface CreateAppInput {
  config: AppConfig;
  sequelize: Sequelize;
  models: ModelBundle;
}
