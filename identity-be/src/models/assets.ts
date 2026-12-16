// assets: generated files (SVG banners, stats cards…) committed next to a published README.
// One row per file; filenames are unique within a project (services/publish.ts).
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { DataTypesModule } from './types';

export interface Asset extends Model<InferAttributes<Asset>, InferCreationAttributes<Asset>> {
  id: CreationOptional<string>;
  projectId: string;
  kind: string;
  filename: string;
  content: string;
  sha: string | null;
  publishedUrl: string | null;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const assets = sequelize.define<Asset>(
    'assets',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // The project it belongs to (projects.id). Deleting the project deletes its assets.
      projectId: {
        type: DataTypes.UUID,
        required: true,
        allowNull: false,
      },
      // File type, e.g. "svg".
      kind: {
        type: DataTypes.STRING(20),
        required: true,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Kind is required' },
          len: { args: [0, 20], msg: 'Kind must be at most 20 characters' },
        },
      },
      // Path inside the repository, e.g. "profileforge/hero-1a2b.svg".
      filename: {
        type: DataTypes.STRING(255),
        required: true,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Filename is required' },
          len: { args: [0, 255], msg: 'Filename must be at most 255 characters' },
        },
      },
      // File contents as committed.
      content: {
        type: DataTypes.TEXT,
        required: true,
        allowNull: false,
      },
      // Blob SHA GitHub returned for the file. Null until published.
      sha: {
        type: DataTypes.STRING(64),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 64], msg: 'SHA must be at most 64 characters' },
        },
      },
      // Raw URL the README links to. Null until published.
      publishedUrl: {
        type: DataTypes.STRING(500),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 500], msg: 'Published URL must be at most 500 characters' },
        },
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
      tableName: 'assets',
      underscored: true,
    },
  );
  return assets;
};
