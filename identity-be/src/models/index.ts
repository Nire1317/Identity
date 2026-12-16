// Loads every model (one file per table) and wires up the associations.
// Column names are snake_case in the database (`underscored: true`) and camelCase in code;
// the schema itself is owned by the migrations in ../migrations.
import { DataTypes, type ModelStatic, type Sequelize } from 'sequelize';
import defineAssets, { type Asset } from './assets';
import defineComponents, { type Component } from './components';
import defineProjectVersions, { type ProjectVersion } from './project-versions';
import defineProjects, { type Project } from './projects';
import defineSessions, { type SessionRecord } from './sessions';
import defineTemplates, { type Template } from './templates';
import defineUsers, { type User } from './users';

export type { Asset, Component, Project, ProjectVersion, SessionRecord, Template, User };

export interface ModelBundle {
  User: ModelStatic<User>;
  Project: ModelStatic<Project>;
  ProjectVersion: ModelStatic<ProjectVersion>;
  Template: ModelStatic<Template>;
  Component: ModelStatic<Component>;
  Asset: ModelStatic<Asset>;
  SessionRecord: ModelStatic<SessionRecord>;
}

export function createModels(sequelize: Sequelize): ModelBundle {
  const users = defineUsers(sequelize, DataTypes);
  const projects = defineProjects(sequelize, DataTypes);
  const project_versions = defineProjectVersions(sequelize, DataTypes);
  const templates = defineTemplates(sequelize, DataTypes);
  const components = defineComponents(sequelize, DataTypes);
  const assets = defineAssets(sequelize, DataTypes);
  const sessions = defineSessions(sequelize, DataTypes);

  // A user owns many projects; deleting the user deletes them.
  users.hasMany(projects, { foreignKey: 'userId', as: 'projects', onDelete: 'CASCADE' });
  projects.belongsTo(users, { foreignKey: 'userId', as: 'user' });

  // A project keeps up to 20 snapshots.
  projects.hasMany(project_versions, {
    foreignKey: 'projectId',
    as: 'versions',
    onDelete: 'CASCADE',
  });
  project_versions.belongsTo(projects, { foreignKey: 'projectId', as: 'project' });

  // A project's generated files from its last publish.
  projects.hasMany(assets, { foreignKey: 'projectId', as: 'assets', onDelete: 'CASCADE' });
  assets.belongsTo(projects, { foreignKey: 'projectId', as: 'project' });

  return {
    User: users,
    Project: projects,
    ProjectVersion: project_versions,
    Template: templates,
    Component: components,
    Asset: assets,
    SessionRecord: sessions,
  };
}
