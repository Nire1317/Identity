// sessions: server-side login sessions for express-session (utils/session-store.ts).
// The cookie carries only `sid`; expired rows are removed on read and every 6 hours.
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { DataTypesModule } from './types';

export interface SessionRecord extends Model<
  InferAttributes<SessionRecord>,
  InferCreationAttributes<SessionRecord>
> {
  sid: string;
  data: string;
  expiresAt: Date;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const sessions = sequelize.define<SessionRecord>(
    'sessions',
    {
      // Primary key: the random session id from the cookie.
      sid: {
        type: DataTypes.STRING(64),
        primaryKey: true,
        required: true,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Session id is required' },
          len: { args: [0, 64], msg: 'Session id must be at most 64 characters' },
        },
      },
      // The session object as JSON text (user id, OAuth state, cookie settings).
      data: {
        type: DataTypes.TEXT,
        required: true,
        allowNull: false,
      },
      // When the session stops being valid (UTC).
      expiresAt: {
        type: DataTypes.DATE,
        required: true,
        allowNull: false,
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
      tableName: 'sessions',
      underscored: true,
    },
  );
  return sessions;
};
