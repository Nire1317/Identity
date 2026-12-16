// projects: one profile README a user is building. `config` is the whole builder state
// (theme + sections), validated by the shared Zod schema before it reaches the model.
// A published project remembers where it was written (checked by publishedHasTarget).
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { ProjectConfig, PublishStatus } from '@profileforge/shared';
import type { DataTypesModule } from './types';

export const PUBLISH_STATUSES: PublishStatus[] = ['draft', 'published', 'failed'];

export interface Project extends Model<InferAttributes<Project>, InferCreationAttributes<Project>> {
  id: CreationOptional<string>;
  userId: string;
  title: string;
  config: ProjectConfig;
  templateSlug: string | null;
  publishStatus: PublishStatus;
  publishedAt: Date | null;
  publishedRepo: string | null;
  publishedPath: string | null;
  publishedUrl: string | null;
  publishedSha: string | null;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const JSON_TYPE = sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;

  const projects = sequelize.define<Project>(
    'projects',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // The owner (users.id). Deleting the user deletes their projects.
      userId: {
        type: DataTypes.UUID,
        required: true,
        allowNull: false,
      },
      // Title shown on the dashboard; kept equal to config.title. Stored trimmed.
      title: {
        type: DataTypes.STRING(120),
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('title', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Title is required' },
          len: { args: [0, 120], msg: 'Title must be at most 120 characters' },
        },
      },
      // Builder state: { title, theme, sections[] }. Validated by utils/validation.ts.
      config: {
        type: JSON_TYPE,
        required: true,
        allowNull: false,
        validate: {
          isConfigObject(value: unknown) {
            const sections = (value as { sections?: unknown } | null)?.sections;
            if (typeof value !== 'object' || value === null || !Array.isArray(sections)) {
              throw new Error('Config must be an object with a sections list');
            }
          },
        },
      },
      // Template it started from (templates.slug), or null for blank / imported projects.
      templateSlug: {
        type: DataTypes.STRING(80),
        required: false,
        allowNull: true,
        set(value) {
          this.setDataValue('templateSlug', value == null ? null : String(value).trim());
        },
        validate: {
          len: { args: [0, 80], msg: 'Template slug must be at most 80 characters' },
        },
      },
      // "draft", "published" or "failed". Editing after a restore sets it back to "draft".
      publishStatus: {
        type: DataTypes.STRING(20),
        defaultValue: 'draft',
        required: true,
        allowNull: false,
        validate: {
          isIn: {
            args: [PUBLISH_STATUSES],
            msg: 'Publish status must be draft, published or failed',
          },
        },
      },
      // When it was last published (UTC).
      publishedAt: {
        type: DataTypes.DATE,
        required: false,
        allowNull: true,
      },
      // Repository it was published to, "owner/repo".
      publishedRepo: {
        type: DataTypes.STRING(140),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 140], msg: 'Published repository must be at most 140 characters' },
        },
      },
      // Path of the README inside that repository, e.g. "README.md".
      publishedPath: {
        type: DataTypes.STRING(255),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 255], msg: 'Published path must be at most 255 characters' },
        },
      },
      // GitHub URL of the published README.
      publishedUrl: {
        type: DataTypes.STRING(500),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 500], msg: 'Published URL must be at most 500 characters' },
        },
      },
      // Blob SHA of the README GitHub returned after the last publish.
      publishedSha: {
        type: DataTypes.STRING(64),
        required: false,
        allowNull: true,
        validate: {
          len: { args: [0, 64], msg: 'Published SHA must be at most 64 characters' },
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
      tableName: 'projects',
      underscored: true,
      validate: {
        publishedHasTarget(this: Project) {
          if (this.publishStatus === 'published' && (!this.publishedAt || !this.publishedRepo)) {
            throw new Error('A published project must record when and where it was published');
          }
        },
      },
    },
  );
  return projects;
};
