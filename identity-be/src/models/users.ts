// users: a person who signed in, through GitHub OAuth or the local demo sign-in.
// The GitHub token is stored encrypted (utils/crypto.ts) and is never sent to the browser.
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import { assertStringList, type DataTypesModule } from './types';

export interface User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  id: CreationOptional<string>;
  githubId: string;
  login: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
  accessTokenEnc: string | null;
  tokenScopes: string[] | null;
  tokenUpdatedAt: Date | null;
  connectedAt: Date | null;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const JSON_TYPE = sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;

  const users = sequelize.define<User>(
    'users',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // GitHub's numeric user id as text, or "dev-local" for the demo account. Unique.
      githubId: {
        type: DataTypes.STRING(32),
        unique: true,
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('githubId', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'GitHub id is required' },
          len: { args: [0, 32], msg: 'GitHub id must be at most 32 characters' },
        },
      },
      // GitHub username, e.g. "octocat". Refreshed on every sign-in. Stored trimmed.
      login: {
        type: DataTypes.STRING(39),
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('login', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Login is required' },
          len: { args: [0, 39], msg: 'Login must be at most 39 characters' },
        },
      },
      // Display name from GitHub, if the user set one. Stored trimmed.
      name: {
        type: DataTypes.STRING(200),
        required: false,
        allowNull: true,
        set(value) {
          this.setDataValue('name', value == null ? null : String(value).trim());
        },
        validate: {
          len: { args: [0, 200], msg: 'Name must be at most 200 characters' },
        },
      },
      // Public or primary email from GitHub, if any. Stored trimmed.
      email: {
        type: DataTypes.STRING(254),
        required: false,
        allowNull: true,
        set(value) {
          this.setDataValue('email', value == null ? null : String(value).trim());
        },
        validate: {
          len: { args: [0, 254], msg: 'Email must be at most 254 characters' },
        },
      },
      // Avatar image URL from GitHub. Empty for the demo account.
      avatarUrl: {
        type: DataTypes.STRING(500),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 500], msg: 'Avatar URL must be at most 500 characters' },
        },
      },
      // GitHub access token, AES-256-GCM encrypted ("v1.<iv>.<tag>.<data>"). Null when disconnected.
      accessTokenEnc: {
        type: DataTypes.TEXT,
        required: false,
        allowNull: true,
      },
      // OAuth scopes granted with the token, e.g. ["read:user", "public_repo"].
      tokenScopes: {
        type: JSON_TYPE,
        required: false,
        allowNull: true,
        validate: {
          isStringList(value: unknown) {
            assertStringList(value, 'Token scopes must be a list of strings');
          },
        },
      },
      // When the stored token was last replaced (UTC).
      tokenUpdatedAt: {
        type: DataTypes.DATE,
        required: false,
        allowNull: true,
      },
      // When GitHub was first connected (UTC). Cleared on disconnect.
      connectedAt: {
        type: DataTypes.DATE,
        required: false,
        allowNull: true,
      },
      // When it was created (UTC). Set automatically.
      createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        required: false,
        allowNull: false,
      },
      // When it was last changed (UTC). Set automatically.
      updatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        required: false,
        allowNull: false,
      },
    },
    {
      tableName: 'users',
      underscored: true,
    },
  );
  return users;
};
