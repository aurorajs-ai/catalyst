import type { SQL } from 'drizzle-orm';

/**
 * Minimal raw-SQL execution surface shared by the `tools` BC's DDL-executing
 * services (`ToolsExecuteProcedureService`, `ToolsExecuteMigrationService`):
 * `execute` runs arbitrary parameterized SQL (DDL/introspection are not
 * expressible via the Drizzle query builder) and `transaction` scopes DDL +
 * introspection + flag update atomically. Mirrors the shape of
 * `DrizzleRepositoryBase`'s `DrizzleDatabaseLike` (kept structural so unit
 * tests mock it without a live Postgres) — `DRIZZLE_CONNECTION` resolves to a
 * richer object that satisfies this narrower interface.
 */
export interface DrizzleRawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[] }>;
  transaction<T>(callback: (tx: DrizzleRawSqlConnection) => Promise<T>): Promise<T>;
}
