// components: the catalogue of section types (hero, about, tech stack…) the builder offers.
// Official ones come from @profileforge/component-library and are upserted by key on seed.
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Model,
  Sequelize,
} from 'sequelize';
import type { DataTypesModule } from './types';

export interface Component extends Model<
  InferAttributes<Component>,
  InferCreationAttributes<Component>
> {
  id: CreationOptional<string>;
  key: string;
  name: string;
  category: string;
  description: string;
  schema: Record<string, unknown>;
  defaultProps: Record<string, unknown>;
  isOfficial: CreationOptional<boolean>;
  author: string;
  createdAt: CreationOptional<Date>;
  updatedAt: CreationOptional<Date>;
}

export default (sequelize: Sequelize, DataTypes: DataTypesModule) => {
  const JSON_TYPE = sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;

  const components = sequelize.define<Component>(
    'components',
    {
      // Primary key (UUID v4). Generated on create.
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
        required: true,
        allowNull: false,
      },
      // Section type it describes, e.g. "hero". Unique. Stored trimmed.
      key: {
        type: DataTypes.STRING(80),
        unique: true,
        required: true,
        allowNull: false,
        set(value) {
          this.setDataValue('key', String(value ?? '').trim());
        },
        validate: {
          notEmpty: { msg: 'Key is required' },
          len: { args: [0, 80], msg: 'Key must be at most 80 characters' },
        },
      },
      // Display name in the section palette, e.g. "Hero banner". Stored trimmed.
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
      // Palette group, e.g. "Intro" or "Showcase". Stored trimmed.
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
      // One-line explanation shown in the palette.
      description: {
        type: DataTypes.TEXT,
        required: true,
        allowNull: false,
        validate: {
          notEmpty: { msg: 'Description is required' },
        },
      },
      // Editor field definitions: { fields: [...] }.
      schema: {
        type: JSON_TYPE,
        required: true,
        allowNull: false,
      },
      // Props a newly added section starts with.
      defaultProps: {
        type: JSON_TYPE,
        required: true,
        allowNull: false,
      },
      // True for components shipped with Identity.
      isOfficial: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        required: false,
        allowNull: false,
      },
      // Who made it. "Identity" for official components.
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
      tableName: 'components',
      underscored: true,
    },
  );
  return components;
};
