import { ToolsProcedureTypeEnum } from '@api/graphql.js';
import { DrizzleRawSqlConnection } from '@app/tools/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { sql } from 'drizzle-orm';
import { createHash } from 'node:crypto';

/** Renders a non-Error throw for a server log line without the default "[object Object]". */
const stringifyThrown = (value: unknown): string => {
  try {
    return JSON.stringify(value) ?? 'undefined';
  } catch {
    return 'non-serializable (circular) value';
  }
};

/** camelCase field → snake_case `tools_procedure` column (F1 Drizzle schema naming). */
const FLAG_COLUMN_MAP: Record<string, string> = {
  isActive: 'is_active',
  isExecuted: 'is_executed',
  isUpdated: 'is_updated',
  executedAt: 'executed_at',
  checkedAt: 'checked_at',
  hash: 'hash',
};

export interface ExecuteDdlOptions {
  /** The raw SQL DDL statement to execute (up-script or down-script). */
  ddl: string;
  /** UUID of the ToolsProcedure row to update after a successful deploy. */
  procedureId: string;
  /** Procedure name as stored in the database catalog. */
  procedureName: string;
  /** Enum type — drives which pg_get_*def function to call. */
  procedureType: ToolsProcedureTypeEnum;
  /** Extra flags to set on the row after a successful deploy. */
  flagUpdates?: Record<string, unknown>;
  /**
   * Optional external transaction handle to join. When provided, executeDdl
   * runs ALL operations (DDL + introspection + flag update) on this handle and
   * does NOT open a new one. Used by run-scripts to achieve a genuine
   * all-or-nothing batch deploy.
   */
  transaction?: DrizzleRawSqlConnection;
}

/**
 * ToolsExecuteProcedureService
 *
 * Low-level transactional DDL execution for the tools/procedure lifecycle.
 *
 * Responsibilities:
 *  1. Open ONE Drizzle transaction (`db.transaction`) unless an external one
 *     is provided.
 *  2. Execute the given DDL via `db.execute(sql.raw(ddl))`.
 *  3. After success, capture the Postgres-normalized live definition via
 *     pg_get_functiondef (FUNCTION/PROCEDURE) or pg_get_triggerdef (TRIGGER).
 *  4. Compute a SHA-256 hash of that normalized definition.
 *  5. Update the ToolsProcedure row flags (isExecuted, isActive, executedAt,
 *     hash, …) inside the SAME transaction, parameterized by id — no live
 *     model instance needed (Drizzle port drops the Sequelize `procedureModel`
 *     instance parameter the incumbent required).
 *  6. On any failure: let the callback throw so the Drizzle transaction rolls
 *     back automatically — no half-applied state.
 */
@Injectable()
export class ToolsExecuteProcedureService {
  constructor(@Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleRawSqlConnection) {}

  /**
   * Execute a DDL statement in a Postgres transaction, capture the live
   * normalized definition hash, and update the procedure row — all atomically.
   *
   * On failure the transaction rolls back automatically (the callback throws
   * before the transaction resolves) and the caller receives an HttpException
   * with a translation key suitable for the Aurora error pipeline.
   */
  async executeDdl(options: ExecuteDdlOptions): Promise<void> {
    const {
      ddl,
      procedureId,
      procedureName,
      procedureType,
      flagUpdates = {},
      transaction: externalTx,
    } = options;

    const runOnTx = async (tx: DrizzleRawSqlConnection): Promise<void> => {
      // Step 1 — execute the DDL. `sql.raw` because the DDL text IS the statement,
      // not a value to bind.
      await tx.execute(sql.raw(ddl));

      // Step 2 — capture the Postgres-normalized live definition hash.
      // Only computed when the caller did not explicitly provide a hash value
      // (e.g. down-script sets hash:null explicitly — respect that intent even
      // if the object were somehow still visible in the catalog after a silent DROP).
      const hashFromCatalog =
        'hash' in flagUpdates
          ? undefined
          : await this.computeLiveHash(procedureName, procedureType, tx);
      const resolvedHash = 'hash' in flagUpdates ? flagUpdates['hash'] : hashFromCatalog;

      // Step 3 — update the row flags inside the same transaction, parameterized by id.
      const setFragments = Object.entries({ ...flagUpdates, hash: resolvedHash }).map(
        ([field, value]) => sql`${sql.identifier(FLAG_COLUMN_MAP[field] ?? field)} = ${value}`,
      );
      await tx.execute(
        sql`UPDATE tools_procedure SET ${sql.join(setFragments, sql.raw(', '))} WHERE id = ${procedureId}`,
      );
    };

    const work = externalTx ? runOnTx(externalTx) : this.db.transaction(runOnTx);

    await work.catch((error: unknown) => {
      // A non-Error throw stringifies to "[object Object]" via String(); JSON.stringify gives an
      // actually readable server log line for whatever got thrown.
      const rawMessage = error instanceof Error ? error.message : stringifyThrown(error);
      // Log raw DB error server-side only — never leak Postgres internals to the client.
      console.error(
        `[ToolsExecuteProcedureService] DDL failed for "${procedureName}": ${rawMessage}`,
      );
      throw new HttpException(
        {
          translation: 'tools.error.ddlExecutionFailed',
          params: { name: procedureName },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    });
  }

  /**
   * Update the row flags WITHOUT running any DDL — used by the drift-check
   * lifecycle op (isUpdated/checkedAt only, no transaction needed: a plain
   * flag write, not a DDL-execution + introspection + flag-write unit).
   */
  async updateFlags(procedureId: string, flagUpdates: Record<string, unknown>): Promise<void> {
    const setFragments = Object.entries(flagUpdates).map(
      ([field, value]) => sql`${sql.identifier(FLAG_COLUMN_MAP[field] ?? field)} = ${value}`,
    );
    await this.db.execute(
      sql`UPDATE tools_procedure SET ${sql.join(setFragments, sql.raw(', '))} WHERE id = ${procedureId}`,
    );
  }

  /**
   * Recompute the Postgres-normalized live definition hash for an existing
   * database object. Returns null when the object does not exist in the
   * catalog (procedure has been dropped outside the platform).
   *
   * Always uses `sql` tagged-template parameters for the name lookup — never
   * string interpolation.
   *
   * @param name - Exact object name as stored in pg_catalog.
   * @param type - Drives which introspection function to use.
   * @param tx - Optional transaction handle (pass the open tx when called from
   *   executeDdl; pass null to run a fresh query against the pool-backed db).
   */
  async computeLiveHash(
    name: string,
    type: ToolsProcedureTypeEnum,
    tx: DrizzleRawSqlConnection | null,
  ): Promise<string | null> {
    const rows = await this.fetchLiveDefinition(name, type, tx);
    if (!rows || rows.length === 0) {
      return null;
    }
    const definition = (rows[0] as { hash_source: string }).hash_source;
    return createHash('sha256').update(definition).digest('hex');
  }

  // ─── private helpers ─────────────────────────────────────────────────────

  private async fetchLiveDefinition(
    name: string,
    type: ToolsProcedureTypeEnum,
    tx: DrizzleRawSqlConnection | null,
  ): Promise<Array<{ hash_source: string }>> {
    const runner = tx ?? this.db;

    if (type === ToolsProcedureTypeEnum.TRIGGER) {
      // Triggers: use pg_get_triggerdef; join via pg_trigger + pg_class for name lookup.
      const result = await runner.execute<{ hash_source: string }>(sql`
        SELECT pg_get_triggerdef(t.oid) AS hash_source
          FROM pg_trigger t
          JOIN pg_class c ON c.oid = t.tgrelid
         WHERE t.tgname = ${name}
           AND NOT t.tgisinternal
         LIMIT 1
      `);
      return result.rows;
    }

    // FUNCTION / PROCEDURE: use pg_get_functiondef via pg_proc + pg_namespace.
    const result = await runner.execute<{ hash_source: string }>(sql`
      SELECT pg_get_functiondef(p.oid) AS hash_source
        FROM pg_proc p
        JOIN pg_namespace n ON n.oid = p.pronamespace
       WHERE p.proname = ${name}
         AND n.nspname = current_schema()
       LIMIT 1
    `);
    return result.rows;
  }
}
