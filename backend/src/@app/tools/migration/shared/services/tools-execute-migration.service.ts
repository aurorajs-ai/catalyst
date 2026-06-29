import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { InjectConnection } from '@nestjs/sequelize';
import { QueryTypes, Sequelize, Transaction } from 'sequelize';

export interface ExecuteMigrationDdlOptions {
  /** The raw SQL DDL statement to execute (up-script or down-script). */
  ddl: string;
  /** Migration name as stored in the database (for error messages). */
  migrationName: string;
  /**
   * A Sequelize model instance (already fetched by the caller) so this
   * service does not need a repository reference itself.
   */
  migrationModel: {
    update: (
      values: Record<string, unknown>,
      opts: { transaction: Transaction },
    ) => Promise<unknown>;
  };
  /** Flags to set on the row after a successful deploy. */
  flagUpdates: Record<string, unknown>;
  /**
   * Optional external transaction to join. When provided, executeDdl runs ALL
   * operations (DDL + flag update) on this transaction and does NOT open a new
   * one. Used by run-scripts to achieve a genuine all-or-nothing batch deploy.
   * When absent, executeDdl opens its own transaction (single up/down use case).
   */
  transaction?: Transaction;
}

/**
 * ToolsExecuteMigrationService
 *
 * Low-level transactional DDL execution for the tools/migration lifecycle.
 *
 * Responsibilities:
 *  1. Open ONE Sequelize transaction (or join an external one for batches).
 *  2. Execute the given DDL with QueryTypes.RAW (NOT QueryTypes.SELECT).
 *  3. After success, update the ToolsMigration row flags inside the SAME tx.
 *  4. On any failure: let the callback throw so Sequelize rolls back the
 *     transaction automatically — no half-applied state.
 *
 * Key differences from ToolsExecuteProcedureService (D1):
 *  - NO catalog introspection (no pg_get_functiondef, no pg_get_triggerdef).
 *  - NO hash computation — migrations leave no live object to introspect.
 *  - NO `type` branching — all migrations are treated uniformly.
 *  - The interface is simpler: flagUpdates is the ONLY post-DDL update.
 */
@Injectable()
export class ToolsExecuteMigrationService {
  constructor(@InjectConnection() private readonly sequelize: Sequelize) {}

  /**
   * Execute a DDL statement in a Postgres transaction and update the migration
   * row flags — all atomically.
   *
   * On failure the transaction rolls back automatically (Sequelize propagates
   * the exception from the callback) and the caller receives an HttpException
   * with a translation key suitable for the Aurora error pipeline.
   */
  async executeDdl(options: ExecuteMigrationDdlOptions): Promise<void> {
    const { ddl, migrationName, migrationModel, flagUpdates, transaction: externalTx } = options;

    const runOnTransaction = async (t: Transaction): Promise<void> => {
      // Step 1 — execute the DDL with the correct mode (NOT QueryTypes.SELECT)
      await this.sequelize.query(ddl, {
        type: QueryTypes.RAW,
        transaction: t,
      });

      // Step 2 — update the row flags inside the same transaction
      await migrationModel.update(flagUpdates, { transaction: t });
    };

    const work = externalTx
      ? runOnTransaction(externalTx)
      : this.sequelize.transaction(runOnTransaction);

    await work.catch((error: unknown) => {
      const rawMessage = error instanceof Error ? error.message : String(error);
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
