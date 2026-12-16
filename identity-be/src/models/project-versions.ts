// project_versions: a saved snapshot of a project (config + rendered README).
// Numbered 1, 2, 3… per project; only the newest 20 are kept (services/versions.ts).
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { ProjectConfig } from '@profileforge/shared';
import type { DataTypesModule } from './types';

export interface ProjectVersion extends Model<
  InferAttributes<ProjectVersion>,
  InferCreationAttributes<ProjectVersion>
> {
  id: CreationOptional<string>;
  projectId: string;
  version: number;
  config: ProjectConfig;
  markdown: string;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const JSON_TYPE = sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;

  const project_versions = sequelize.define<ProjectVersion>(
    'project_versions',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // The project it snapshots (projects.id). Deleting the project deletes its versions.
      projectId: {
        type: DataTypes.UUID,
        required: true,
        allowNull: false,
      },
      // Sequence number within the project, starting at 1. Unique per project.
      version: {
        type: DataTypes.INTEGER,
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue(
            'version',
            (value === '' || value == null ? null : Number(value)) as number,
          );
        },
        validate: {
          notNull: { msg: 'Version must be a whole number' },
          isInt: { msg: 'Version must be a whole number' },
          min: { args: [1], msg: 'Version must be at least 1' },
        },
      },
      // The project config as it was when the snapshot was taken.
      config: {
        type: JSON_TYPE,
        required: true,
        allowNull: false,
      },
      // The README rendered from that config.
      markdown: {
        type: DataTypes.TEXT,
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
      tableName: 'project_versions',
      underscored: true,
    },
  );
  return project_versions;
};
