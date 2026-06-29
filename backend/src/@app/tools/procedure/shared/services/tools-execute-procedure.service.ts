import { ToolsProcedureTypeEnum } from '@api/graphql';
import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { createHash } from 'node:crypto';
import { QueryTypes, Sequelize, Transaction } from 'sequelize';

export interface ExecuteDdlOptions {
  /** The raw SQL DDL statement to execute (up-script or down-script). */
  ddl: string;
  /** UUID of the ToolsProcedure row to update after a successful deploy. */
  procedureId: string;
  /** Procedure name as stored in the database catalog. */
  procedureName: string;
  /** Enum type — drives which pg_get_*def function to call. */
  procedureType: ToolsProcedureTypeEnum;
  /**
   * A Sequelize model *instance* (already fetched by the caller) so this
   * service does not need a repository reference itself. Callers pass
   * `await ToolsProcedureModel.findOne(…)` to keep responsibility separate.
   */
  procedureModel: {
    // Return type is intentionally broad — Sequelize instance .update() returns Promise<this>,
    // not Promise<void>. Using Promise<unknown> lets real model instances satisfy the interface
    // without a cast while still expressing "we don't use the return value".
    update: (
      values: Record<string, unknown>,
      opts: { transaction: Transaction },
    ) => Promise<unknown>;
  };
  /** Extra flags to set on the row after a successful deploy. */
  flagUpdates?: Record<string, unknown>;
  /**
   * Optional external transaction to join. When provided, executeDdl runs ALL
   * operations (DDL + introspection + flag update) on this transaction and does
   * NOT open a new one. Used by run-scripts to achieve a genuine all-or-nothing
   * batch deploy. When absent, executeDdl opens its own transaction (single
   * up/down/check use case).
   */
  transaction?: Transaction;
}

/**
 * ToolsExecuteProcedureService
 *
 * Low-level transactional DDL execution for the tools/procedure lifecycle.
 *
 * Responsibilities:
 *  1. Open ONE Sequelize transaction.
 *  2. Execute the given DDL with QueryTypes.RAW (NOT QueryTypes.SELECT).
 *  3. After success, capture the Postgres-normalized live definition via
 *     pg_get_functiondef (FUNCTION/PROCEDURE) or pg_get_triggerdef (TRIGGER).
 *  4. Compute a SHA-256 hash of that normalized definition.
 *  5. Update the ToolsProcedure row flags (isExecuted, isActive, executedAt,
 *     hash, …) inside the SAME transaction.
 *  6. On any failure: let the callback throw so Sequelize rolls back the
 *     transaction automatically — no half-applied state.
 *
 * Design note: this service receives the Sequelize model *instance* from its
 * callers rather than injecting the repository itself. This keeps the service
 * focused on the transactional DDL concern and avoids a circular dependency
 * between shared/ and the application/ handlers.
 */
@Injectable()
export class ToolsExecuteProcedureService {
  constructor(@InjectConnection() private readonly sequelize: Sequelize) {}

  /**
   * Execute a DDL statement in a Postgres transaction, capture the live
   * normalized definition hash, and update the procedure row — all atomically.
   *
   * On failure the transaction rolls back automatically (Sequelize propagates
   * the exception from the callback) and the caller receives an HttpException
   * with a translation key suitable for the Aurora error pipeline.
   */
  async executeDdl(options: ExecuteDdlOptions): Promise<void> {
    const {
      ddl,
      procedureName,
      procedureType,
      procedureModel,
      flagUpdates = {},
      transaction: externalTx,
    } = options;

    const runOnTransaction = async (t: Transaction): Promise<void> => {
      // Step 1 — execute the DDL with the correct mode
      await this.sequelize.query(ddl, {
        type: QueryTypes.RAW,
        transaction: t,
      });

      // Step 2 — capture the Postgres-normalized live definition hash.
      // Only computed when the caller did not explicitly provide a hash value
      // (e.g. down-script sets hash:null explicitly — respect that intent even
      // if the object were somehow still visible in the catalog after a silent DROP).
      const hashFromCatalog =
        'hash' in flagUpdates
          ? undefined
          : await this.computeLiveHash(procedureName, procedureType, t);
      const resolvedHash = 'hash' in flagUpdates ? flagUpdates['hash'] : hashFromCatalog;

      // Step 3 — update the row flags inside the same transaction
      await procedureModel.update(
        {
          ...flagUpdates,
          hash: resolvedHash,
        },
        { transaction: t },
      );
    };

    const work = externalTx
      ? runOnTransaction(externalTx)
      : this.sequelize.transaction(runOnTransaction);

    await work.catch((error: unknown) => {
      const rawMessage = error instanceof Error ? error.message : String(error);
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
   * Recompute the Postgres-normalized live definition hash for an existing
   * database object. Returns null when the object does not exist in the
   * catalog (procedure has been dropped outside the platform).
   *
   * Always uses bind parameters for the name lookup — never string interpolation.
   *
   * @param name - Exact object name as stored in pg_catalog.
   * @param type - Drives which introspection function to use.
   * @param transaction - Optional transaction context (pass the open tx when
   *   called from executeDdl; pass a fresh query otherwise).
   */
  async computeLiveHash(
    name: string,
    type: ToolsProcedureTypeEnum,
    transaction: Transaction | null,
  ): Promise<string | null> {
    const rows = await this.fetchLiveDefinition(name, type, transaction);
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
    transaction: Transaction | null,
  ): Promise<Array<{ hash_source: string }>> {
    const baseOpts = {
      type: QueryTypes.SELECT as QueryTypes.SELECT,
      replacements: { name },
      ...(transaction ? { transaction } : {}),
    };

    if (type === ToolsProcedureTypeEnum.TRIGGER) {
      // Triggers: use pg_get_triggerdef; join via pg_trigger + pg_class for name lookup.
      return this.sequelize.query<{ hash_source: string }>(
        `SELECT pg_get_triggerdef(t.oid) AS hash_source
           FROM pg_trigger t
           JOIN pg_class c ON c.oid = t.tgrelid
          WHERE t.tgname = :name
            AND NOT t.tgisinternal
          LIMIT 1`,
        baseOpts,
      );
    }

    // FUNCTION / PROCEDURE: use pg_get_functiondef via pg_proc + pg_namespace.
    return this.sequelize.query<{ hash_source: string }>(
      `SELECT pg_get_functiondef(p.oid) AS hash_source
         FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
        WHERE p.proname = :name
          AND n.nspname = current_schema()
        LIMIT 1`,
      baseOpts,
    );
  }
}
