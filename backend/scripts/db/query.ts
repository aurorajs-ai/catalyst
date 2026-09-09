/**
 * Runs a read-only SQL query against the Postgres catalog, for headless
 * workers that have no `psql` in their environment and need to look
 * something up directly (e.g. "what ENUM types exist in this schema?").
 * Mirrors `migrate.ts`'s env-loading and `pg.Pool` construction so both
 * scripts stay consistent without a shared helper module (none exists in
 * `backend/scripts/db/` today, and this alone doesn't earn one).
 *
 * Read-only is enforced twice: `validateReadOnlyQuery()` rejects anything
 * that isn't a single SELECT/WITH statement BEFORE a connection is even
 * opened, and the query itself always runs inside
 * `BEGIN TRANSACTION READ ONLY` so Postgres also refuses a write even if a
 * validation gap ever let one through.
 *
 * Usage:
 *   pnpm db:query "SELECT * FROM iam.account LIMIT 5"
 *   pnpm db:query "SELECT * FROM iam.account LIMIT 5" --json
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Pool } from 'pg';

const BACKEND_ROOT = join(__dirname, '..', '..');

/**
 * Minimal `.env` loader: `KEY = value` per line (matches this repo's `.env`
 * style — spaces around `=` are common), `#`-comments, quoted values.
 * Existing `process.env` values win (never overwritten) so an operator can
 * still override via real environment variables.
 *
 * Copied from `migrate.ts` rather than extracted into a shared module: each
 * script in `backend/scripts/db/` is self-contained by convention.
 */
function loadEnvFile(envPath: string): void {
  if (!existsSync(envPath)) {
    return;
  }

  const lines = readFileSync(envPath, 'utf-8').split('\n');
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) {
      continue;
    }

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) {
      continue;
    }

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    const isQuoted = /^['"]/.test(value);
    if (!isQuoted) {
      const inlineCommentIndex = value.indexOf(' #');
      if (inlineCommentIndex !== -1) {
        value = value.slice(0, inlineCommentIndex).trim();
      }
    }
    value = value.replace(/^['"]|['"]$/g, '');

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

export type ValidateReadOnlyQueryResult =
  { ok: true; query: string } | { ok: false; reason: string };

/**
 * Pure validation, no DB connection: accepts a single SELECT/WITH statement,
 * with at most one trailing `;`. Rejects anything else — including a
 * statement that merely starts with SELECT/WITH as a substring
 * (`SELECTFROM foo`) or that hides a second statement after a `;`.
 */
export function validateReadOnlyQuery(raw: string): ValidateReadOnlyQueryResult {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, reason: 'Query is empty.' };
  }

  const withoutTrailingSemicolon = trimmed.endsWith(';') ? trimmed.slice(0, -1).trimEnd() : trimmed;

  if (withoutTrailingSemicolon.includes(';')) {
    return {
      ok: false,
      reason: 'Only a single SQL statement is allowed (found an embedded `;`).',
    };
  }

  if (!/^(SELECT|WITH)\b/i.test(withoutTrailingSemicolon)) {
    return {
      ok: false,
      reason: 'Only SELECT or WITH statements are allowed (this script is read-only).',
    };
  }

  return { ok: true, query: withoutTrailingSemicolon };
}

/**
 * Runs the already-validated query inside a read-only transaction:
 * `BEGIN TRANSACTION READ ONLY` → query → `COMMIT`, or `ROLLBACK` and
 * re-throw on failure. Always releases the client back to the pool.
 * Takes the `Pool` as a parameter (rather than constructing one itself) so
 * it can be unit-tested against a mocked `pg` client, without a real
 * database connection.
 */
export async function runReadOnlyQuery(
  pool: Pool,
  query: string,
): Promise<Record<string, unknown>[]> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN TRANSACTION READ ONLY');
    const result = await client.query(query);
    await client.query('COMMIT');
    return result.rows;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Plain-text table: header row + aligned columns, no external dependency. */
export function formatAsTable(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) {
    return '(0 rows)';
  }

  const columns = Object.keys(rows[0]);
  const cell = (row: Record<string, unknown>, column: string): string => {
    const value = row[column];
    return value === null || value === undefined ? '' : String(value);
  };
  const columnWidths = columns.map((column) =>
    Math.max(column.length, ...rows.map((row) => cell(row, column).length)),
  );
  const formatRow = (values: string[]): string =>
    values.map((value, index) => value.padEnd(columnWidths[index])).join(' | ');

  const header = formatRow(columns);
  const separator = columnWidths.map((width) => '-'.repeat(width)).join('-+-');
  const body = rows.map((row) => formatRow(columns.map((column) => cell(row, column)))).join('\n');

  return [header, separator, body].join('\n');
}

export function formatAsJson(rows: Record<string, unknown>[]): string {
  return JSON.stringify(rows, null, 2);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const rawQuery = args.find((arg) => arg !== '--json');

  if (!rawQuery) {
    console.error('[db:query] Usage: pnpm db:query "<SQL>" [--json]');
    process.exitCode = 1;
    return;
  }

  const validation = validateReadOnlyQuery(rawQuery);
  if (validation.ok === false) {
    console.error(`[db:query] Rejected: ${validation.reason}`);
    process.exitCode = 1;
    return;
  }

  loadEnvFile(join(BACKEND_ROOT, '.env'));

  const pool = new Pool({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_SCHEMA ?? '',
  });

  try {
    const rows = await runReadOnlyQuery(pool, validation.query);
    console.log(asJson ? formatAsJson(rows) : formatAsTable(rows));
  } finally {
    await pool.end();
  }
}

// Guarded so this module can be `import`ed from a test (to unit-test
// `runReadOnlyQuery` against a mocked `pg.Pool`) without immediately
// connecting to a real database as a side effect of the import.
if (require.main === module) {
  main().catch((error: unknown) => {
    console.error('[db:query] Failed:', error);
    process.exitCode = 1;
  });
}
