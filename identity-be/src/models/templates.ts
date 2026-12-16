// templates: starting points shown in the gallery. The official ones are code in
// @profileforge/component-library and are upserted by slug on seed (services/seeder.ts).
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { ProjectConfig } from '@profileforge/shared';
import { assertStringList, type DataTypesModule } from './types';

export interface Template extends Model<
  InferAttributes<Template>,
  InferCreationAttributes<Template>
> {
  id: CreationOptional<string>;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  accent: string;
  config: ProjectConfig;
  isOfficial: CreationOptional<boolean>;
  author: string;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const JSON_TYPE = sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;

  const templates = sequelize.define<Template>(
    'templates',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // URL-safe identifier, e.g. "minimal-developer". Unique. Stored trimmed.
      slug: {
        type: DataTypes.STRING(80),
        unique: true,
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('slug', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Slug is required' },
          len: { args: [0, 80], msg: 'Slug must be at most 80 characters' },
          is: {
            args: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
            msg: 'Slug may only use lowercase letters, digits and single dashes',
          },
        },
      },
      // Display name, e.g. "Minimal Developer". Stored trimmed.
      name: {
        type: DataTypes.STRING(120),
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('name', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Name is required' },
          len: { args: [0, 120], msg: 'Name must be at most 120 characters' },
        },
      },
      // One-paragraph summary shown on the gallery card.
      description: {
        type: DataTypes.TEXT,
        required: true,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Description is required' },
        },
      },
      // Gallery filter, e.g. "Minimal" or "Professional". Stored trimmed.
      category: {
        type: DataTypes.STRING(60),
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('category', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Category is required' },
          len: { args: [0, 60], msg: 'Category must be at most 60 characters' },
        },
      },
      // Search keywords, e.g. ["dark", "animated"].
      tags: {
        type: JSON_TYPE,
        defaultValue: [],
        required: false,
        allowNull: false,
        validate: {
          isStringList(value: unknown) {
            assertStringList(value, 'Tags must be a list of strings');
          },
        },
      },
      // Card accent colour, "#RRGGBB".
      accent: {
        type: DataTypes.STRING(7),
        required: true,
        allowNull: false,
        validate: {
          is: { args: /^#[0-9a-f]{6}$/i, msg: 'Accent must be a colour like #4F46E5' },
        },
      },
      // The project config a new project copies.
      config: {
        type: JSON_TYPE,
        required: true,
        allowNull: false,
      },
      // True for templates shipped with Identity.
      isOfficial: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        required: false,
        allowNull: false,
      },
      // Who made it. "Identity" for official templates.
      author: {
        type: DataTypes.STRING(120),
        defaultValue: 'Identity',
        required: false,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Author is required' },
          len: { args: [0, 120], msg: 'Author must be at most 120 characters' },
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
      tableName: 'templates',
      underscored: true,
    },
  );
  return templates;
};
