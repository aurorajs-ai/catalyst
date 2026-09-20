/**
 * Applies pending drizzle-kit migrations WITHOUT starting the Nest app
 * (harden-drizzle-migration-workflow, D3). Reuses the exact same `migrate()`
 * from `drizzle-orm/node-postgres/migrator` that
 * `DrizzleMigrationsRunner` (@config/drizzle/drizzle-migrations.module.ts)
 * calls on boot, so both paths share one journal-matching semantics
 * (`drizzle.__drizzle_migrations`, matched by migration NAME).
 *
 * Intended use: deploy pipelines running with `DATABASE_MIGRATE_ON_BOOT=false`
 * (multi-replica prod — see D4/D9 in the change's design.md) apply the schema
 * as an explicit, privileged deploy step instead of racing replicas at boot.
 *
 * `.env` is NOT loaded by Nest here (there is no Nest app) — this script
 * parses it manually (no `dotenv` dependency is installed in `backend/`) so
 * `DATABASE_*` and `DATABASE_MIGRATIONS_*` are available exactly like they
 * are for the app.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import { resolveDrizzleMigrationsJournalConfig } from '@config/drizzle/drizzle-migrations-journal.config.js';

const BACKEND_ROOT = join(import.meta.dirname, '..', '..');
const MIGRATIONS_FOLDER = join(BACKEND_ROOT, 'src', 'database', 'migrations', 'drizzle');

/**
 * Minimal `.env` loader: `KEY = value` per line (matches this repo's `.env`
 * style — spaces around `=` are common), `#`-comments, quoted values.
 * Existing `process.env` values win (never overwritten) so an operator can
 * still override via real environment variables.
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

async function main(): Promise<void> {
  loadEnvFile(join(BACKEND_ROOT, '.env'));

  const pool = new Pool({
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_SCHEMA ?? '',
  });
  const db = drizzle({ client: pool });

  // D9 — same shared resolver the boot runner uses, read from process.env
  // instead of ConfigService (no Nest app in this script).
  const journalConfig = resolveDrizzleMigrationsJournalConfig((key) => process.env[key]);

  try {
    console.log(`[db:migrate] Applying pending migrations from ${MIGRATIONS_FOLDER}...`);
    await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER, ...journalConfig });
    console.log('[db:migrate] Database is up to date.');
  } finally {
    // Close the pool whether migrate() resolves or rejects — otherwise a
    // failed migration leaves the process hanging on an open connection
    // (deploy pipelines waiting indefinitely instead of failing fast).
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error('[db:migrate] Failed:', error);
  process.exitCode = 1;
});
