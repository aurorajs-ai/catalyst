import { DrizzleRawSqlConnection } from '@app/tools/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';

/** Renders a non-Error throw for a server log line without the default "[object Object]". */
const stringifyThrown = (value: unknown): string => {
  try {
    return JSON.stringify(value) ?? 'undefined';
  } catch {
    return 'non-serializable (circular) value';
  }
};

/** camelCase field → snake_case `tools_migration` column (F1 Drizzle schema naming). */
const FLAG_COLUMN_MAP: Record<string, string> = {
  isActive: 'is_active',
  isExecuted: 'is_executed',
  executedAt: 'executed_at',
};

export interface ExecuteMigrationDdlOptions {
  /** The raw SQL DDL statement to execute (up-script or down-script). */
  ddl: string;
  /** UUID of the ToolsMigration row to update after a successful deploy. */
  migrationId: string;
  /** Migration name as stored in the database (for error messages). */
  migrationName: string;
  /** Flags to set on the row after a successful deploy. */
  flagUpdates: Record<string, unknown>;
  /**
   * Optional external transaction handle to join. When provided, executeDdl
   * runs ALL operations (DDL + flag update) on this handle and does NOT open a
   * new one. Used by run-scripts to achieve a genuine all-or-nothing batch
   * deploy. When absent, executeDdl opens its own transaction.
   */
  transaction?: DrizzleRawSqlConnection;
}

/**
 * ToolsExecuteMigrationService
 *
 * Low-level transactional DDL execution for the tools/migration lifecycle.
 *
 * Responsibilities:
 *  1. Open ONE Drizzle transaction (`db.transaction`) unless an external
 *     handle is provided.
 *  2. Execute the given DDL via `db.execute(sql.raw(ddl))`.
 *  3. After success, update the ToolsMigration row flags inside the SAME tx,
 *     parameterized by id.
 *  4. On any failure: let the callback throw so the Drizzle transaction rolls
 *     back automatically — no half-applied state.
 *
 * Key differences from ToolsExecuteProcedureService (D1):
 *  - NO catalog introspection (no pg_get_functiondef, no pg_get_triggerdef).
 *  - NO hash computation — migrations leave no live object to introspect.
 *  - NO `type` branching — all migrations are treated uniformly.
 *  - The interface is simpler: flagUpdates is the ONLY post-DDL update.
 */
@Injectable()
export class ToolsExecuteMigrationService {
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleRawSqlConnection) {}

  /**
   * Execute a DDL statement in a Postgres transaction and update the migration
   * row flags — all atomically.
   *
   * On failure the transaction rolls back automatically (the callback throws
   * before the transaction resolves) and the caller receives an HttpException
   * with a translation key suitable for the Aurora error pipeline.
   */
  async executeDdl(options: ExecuteMigrationDdlOptions): Promise<void> {
    const { ddl, migrationId, migrationName, flagUpdates, transaction: externalTx } = options;

    const runOnTx = async (tx: DrizzleRawSqlConnection): Promise<void> => {
      // Step 1 — execute the DDL. `sql.raw` because the DDL text IS the statement.
      await tx.execute(sql.raw(ddl));

      // Step 2 — update the row flags inside the same transaction, parameterized by id.
      const setFragments = Object.entries(flagUpdates).map(
        ([field, value]) => sql`${sql.identifier(FLAG_COLUMN_MAP[field] ?? field)} = ${value}`,
      );
      await tx.execute(
        sql`UPDATE tools_migration SET ${sql.join(setFragments, sql.raw(', '))} WHERE id = ${migrationId}`,
      );
    };

    const work = externalTx ? runOnTx(externalTx) : this.db.transaction(runOnTx);

    await work.catch((error: unknown) => {
      // A non-Error throw stringifies to "[object Object]" via String(); JSON.stringify gives an
      // actually readable server log line for whatever got thrown.
      const rawMessage = error instanceof Error ? error.message : stringifyThrown(error);
      // Log raw DB error server-side only — never leak Postgres internals to the client (D5).
      console.error(
        `[ToolsExecuteMigrationService] DDL failed for "${migrationName}": ${rawMessage}`,
      );
      throw new HttpException(
        {
          translation: 'tools.error.migrationExecutionFailed',
          params: { name: migrationName },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });
  }
}
