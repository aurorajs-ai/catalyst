import type { Logger } from '@nestjs/common';
import { SQL, StringChunk, sql } from 'drizzle-orm';

export const AUDITING_PURGE_BATCH_SIZE = 5000;

/**
 * Minimal raw-SQL surface of the Drizzle connection: the advisory lock and the batched DELETE are
 * not expressible through the query builder. Structural so unit tests mock it without Postgres.
 */
export interface RawSqlConnection {
  execute<TRow extends Record<string, unknown> = Record<string, unknown>>(
    query: SQL,
  ): Promise<{ rows: TRow[]; rowCount?: number | null }>;
  transaction<T>(callback: (tx: RawSqlConnection) => Promise<T>): Promise<T>;
}

export interface PurgeExpiredOptions {
  /** A constant of the caller, never user input: a table name cannot be a bound parameter. */
  table: string;
  /** PostgreSQL advisory lock id reserved for the calling job; distinct from every other scheduler's. */
  lockId: number;
  /** ISO instant: rows created before it are deleted. */
  cutoff: string;
  /** Names the job in the log, e.g. `Data-change`. */
  label: string;
  logger: Logger;
}

/**
 * A DELETE of at most `batchSize` expired ids chosen inside the database, so the backlog is never
 * loaded into the application. Built chunk by chunk so the cutoff and the size stay bound
 * parameters while the table name is part of the text.
 */
function expiredBatchDelete(table: string, cutoff: string): SQL {
  return new SQL([
    new StringChunk(`DELETE FROM ${table} WHERE id IN (
          SELECT id FROM ${table} WHERE created_at < `),
    cutoff,
    new StringChunk(' ORDER BY created_at LIMIT '),
    AUDITING_PURGE_BATCH_SIZE,
    new StringChunk(')'),
  ]);
}

/**
 * Really deletes the expired rows of `table`, in batches. Each batch is its own short transaction
 * holding `pg_try_advisory_xact_lock`, so with several instances one purges per batch; a short
 * batch means the backlog is done. The repository's `delete` is not used: it returns the deleted
 * rows, which would load the whole expired backlog.
 *
 * @returns the rows deleted before the loop ended (it also ends when the lock is lost).
 */
export async function purgeExpiredRecords(
  db: RawSqlConnection,
  options: PurgeExpiredOptions,
): Promise<number> {
  let total = 0;

  for (;;) {
    const deleted = await purgeBatch(db, options);

    if (deleted === null) break;
    total += deleted;
    if (deleted < AUDITING_PURGE_BATCH_SIZE) break;
  }

  return total;
}

/** One short transaction per batch; `null` when another instance holds the lock. */
function purgeBatch(db: RawSqlConnection, options: PurgeExpiredOptions): Promise<number | null> {
  return db.transaction(async (tx) => {
    const lock = await tx.execute<{ acquired: boolean }>(
      sql`SELECT pg_try_advisory_xact_lock(${options.lockId}) AS acquired`,
    );

    if (!lock.rows[0]?.acquired) {
      options.logger.debug(`${options.label} retention skipped: another instance holds the lock.`);
      return null;
    }

    const result = await tx.execute(expiredBatchDelete(options.table, options.cutoff));

    return result.rowCount ?? 0;
  });
}
