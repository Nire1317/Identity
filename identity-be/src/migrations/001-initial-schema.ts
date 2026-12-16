import { DataTypes, type QueryInterface } from 'sequelize';

type MigrationParams = { context: QueryInterface };

function jsonType(queryInterface: QueryInterface) {
  return queryInterface.sequelize.getDialect() === 'postgres' ? DataTypes.JSONB : DataTypes.JSON;
}

export async function up({ context }: MigrationParams): Promise<void> {
  const json = jsonType(context);

  await context.createTable('users', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    github_id: { type: DataTypes.STRING(32), allowNull: false },
    login: { type: DataTypes.STRING(39), allowNull: false },
    name: { type: DataTypes.STRING(200), allowNull: true },
    email: { type: DataTypes.STRING(254), allowNull: true },
    avatar_url: { type: DataTypes.STRING(500), allowNull: true },
    access_token_enc: { type: DataTypes.TEXT, allowNull: true },
    token_scopes: { type: json, allowNull: true },
    token_updated_at: { type: DataTypes.DATE, allowNull: true },
    connected_at: { type: DataTypes.DATE, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('users', ['github_id'], {
    name: 'users_github_id_unique',
    unique: true,
  });
  await context.addIndex('users', ['login'], { name: 'users_login_idx' });

  await context.createTable('templates', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    slug: { type: DataTypes.STRING(80), allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    category: { type: DataTypes.STRING(60), allowNull: false },
    tags: { type: json, allowNull: false },
    accent: { type: DataTypes.STRING(7), allowNull: false },
    config: { type: json, allowNull: false },
    is_official: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    author: { type: DataTypes.STRING(120), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('templates', ['slug'], {
    name: 'templates_slug_unique',
    unique: true,
  });
  await context.addIndex('templates', ['category'], { name: 'templates_category_idx' });

  await context.createTable('components', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    key: { type: DataTypes.STRING(80), allowNull: false },
    name: { type: DataTypes.STRING(120), allowNull: false },
    category: { type: DataTypes.STRING(60), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: false },
    schema: { type: json, allowNull: false },
    default_props: { type: json, allowNull: false },
    is_official: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    author: { type: DataTypes.STRING(120), allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('components', ['key'], {
    name: 'components_key_unique',
    unique: true,
  });

  await context.createTable('projects', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'users', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    title: { type: DataTypes.STRING(120), allowNull: false },
    config: { type: json, allowNull: false },
    template_slug: { type: DataTypes.STRING(80), allowNull: true },
    publish_status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'draft' },
    published_at: { type: DataTypes.DATE, allowNull: true },
    published_repo: { type: DataTypes.STRING(140), allowNull: true },
    published_path: { type: DataTypes.STRING(255), allowNull: true },
    published_url: { type: DataTypes.STRING(500), allowNull: true },
    published_sha: { type: DataTypes.STRING(64), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('projects', ['user_id', 'updated_at'], {
    name: 'projects_user_updated_idx',
  });
  await context.addIndex('projects', ['publish_status'], {
    name: 'projects_publish_status_idx',
  });

  await context.createTable('project_versions', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    project_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'projects', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    version: { type: DataTypes.INTEGER, allowNull: false },
    config: { type: json, allowNull: false },
    markdown: { type: DataTypes.TEXT, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('project_versions', ['project_id', 'version'], {
    name: 'project_versions_project_version_unique',
    unique: true,
  });

  await context.createTable('assets', {
    id: { type: DataTypes.UUID, primaryKey: true, allowNull: false },
    project_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'projects', key: 'id' },
      onDelete: 'CASCADE',
      onUpdate: 'CASCADE',
    },
    kind: { type: DataTypes.STRING(20), allowNull: false },
    filename: { type: DataTypes.STRING(255), allowNull: false },
    content: { type: DataTypes.TEXT, allowNull: false },
    sha: { type: DataTypes.STRING(64), allowNull: true },
    published_url: { type: DataTypes.STRING(500), allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('assets', ['project_id', 'filename'], {
    name: 'assets_project_filename_unique',
    unique: true,
  });

  await context.createTable('sessions', {
    sid: { type: DataTypes.STRING(64), primaryKey: true, allowNull: false },
    data: { type: DataTypes.TEXT, allowNull: false },
    expires_at: { type: DataTypes.DATE, allowNull: false },
    created_at: { type: DataTypes.DATE, allowNull: false },
    updated_at: { type: DataTypes.DATE, allowNull: false },
  });
  await context.addIndex('sessions', ['expires_at'], { name: 'sessions_expires_idx' });
}

export async function down({ context }: MigrationParams): Promise<void> {
  await context.dropTable('sessions');
  await context.dropTable('assets');
  await context.dropTable('project_versions');
  await context.dropTable('projects');
  await context.dropTable('components');
  await context.dropTable('templates');
  await context.dropTable('users');
}
