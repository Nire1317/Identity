import type { QueryInterface } from 'sequelize';
import { down as down001, up as up001 } from './001-initial-schema';
import { down as down002, up as up002 } from './002-enable-row-level-security';

export interface MigrationDefinition {
  name: string;
  up: (params: { context: QueryInterface }) => Promise<void>;
  down: (params: { context: QueryInterface }) => Promise<void>;
}

/** Static list keeps migrations inside the production bundle (no runtime globbing). */
export const migrations: MigrationDefinition[] = [
  { name: '001-initial-schema', up: up001, down: down001 },
  { name: '002-enable-row-level-security', up: up002, down: down002 },
];
