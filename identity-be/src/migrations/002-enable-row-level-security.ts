import type { QueryInterface } from 'sequelize';

type MigrationParams = { context: QueryInterface };

const TABLES = [
  'users',
  'projects',
  'project_versions',
  'templates',
  'components',
  'assets',
  'sessions',
  'schema_migrations',
];

/**
 * Turn on row-level security with no policies, so hosted Postgres APIs (e.g. Supabase's
 * Data API with its `anon` key) can read nothing. The API itself is unaffected: it connects
 * as the role that ran the migrations, which owns these tables, and owners bypass RLS
 * unless it is forced. SQLite has no RLS, so this is a no-op there.
 */
export async function up({ context }: MigrationParams): Promise<void> {
  if (context.sequelize.getDialect() !== 'postgres') return;
  for (const table of TABLES) {
    await context.sequelize.query(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY`);
  }
}

export async function down({ context }: MigrationParams): Promise<void> {
  if (context.sequelize.getDialect() !== 'postgres') return;
  for (const table of TABLES) {
    await context.sequelize.query(`ALTER TABLE "${table}" DISABLE ROW LEVEL SECURITY`);
  }
}
