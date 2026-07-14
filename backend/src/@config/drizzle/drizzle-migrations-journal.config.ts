/**
 * Single point of truth for WHERE the drizzle migrations journal lives
 * (`DATABASE_MIGRATIONS_SCHEMA` / `DATABASE_MIGRATIONS_TABLE`, D9 of
 * harden-drizzle-migration-workflow).
 *
 * Consumed by BOTH `DrizzleMigrationsRunner` (boot, reads via `ConfigService`)
 * and the `db:migrate` script (`src/database/migrations/run-migrations.ts`,
 * reads via `process.env`) — if they diverged, each path would track its own
 * journal and re-apply migrations the other already applied.
 *
 * Defaults: when a var is absent, the key is OMITTED from the returned object
 * (not defaulted to the literal string) so `drizzle-orm`'s own defaults
 * (`drizzle` / `__drizzle_migrations`) apply — one fewer place that can drift
 * from the library's actual default.
 */
export interface DrizzleMigrationsJournalConfig {
  migrationsSchema?: string;
  migrationsTable?: string;
}

export function resolveDrizzleMigrationsJournalConfig(
  getEnv: (key: string) => string | undefined,
): DrizzleMigrationsJournalConfig {
  const migrationsSchema = getEnv('DATABASE_MIGRATIONS_SCHEMA');
  const migrationsTable = getEnv('DATABASE_MIGRATIONS_TABLE');

  return {
    ...(migrationsSchema ? { migrationsSchema } : {}),
    ...(migrationsTable ? { migrationsTable } : {}),
  };
}
