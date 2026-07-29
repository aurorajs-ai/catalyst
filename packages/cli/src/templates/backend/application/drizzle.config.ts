import { defineConfig } from 'drizzle-kit';

/**
 * drizzle-kit configuration — schema-migration generation for the WHOLE app.
 *
 * Decisions (change add-gap-finder-bc, tarea 7.0):
 *
 * - `schema` is a GLOB over the leaf `*.schema.ts` files (CLI-generated, they
 *   import ONLY `drizzle-orm/pg-core`), NOT the merged assembly point
 *   (`src/@config/drizzle/aurora-drizzle-schema.ts`): the merge file imports
 *   tables through the per-module BARRELS, and bundling those drags the whole
 *   application graph into drizzle-kit's parser (ParseError on re-export
 *   hoisting in `@app/dashboard/layout/index.ts` — verified 2026-07-05).
 *   Leaf files are the same table objects the merge spreads, so the DDL is
 *   identical; the runtime source of truth remains the merged file, and its
 *   key-count spec (`aurora-drizzle-schema.spec.ts`) is the tripwire for a BC
 *   present on disk but missing from the runtime merge.
 *
 * - `out` lives under `src/database/migrations/drizzle/`:
 *   (a) `nest-cli.json` already copies `database/**` to `dist/src/`, so the
 *       runtime `migrate()` hook finds the folder in dev AND prod builds;
 *   (b) the platform `tools` migrations loader walks the PARENT directory
 *       FLAT (`readdirSync().filter(endsWith('.sql'))` — subdirectories are
 *       ignored), so drizzle files are never double-registered there. The
 *       `tools` BC keeps owning ad-hoc ALTERs and data migrations; drizzle-kit
 *       owns full-schema DDL (decisión usuario 2026-07-05, Migration Plan).
 *
 * - `dbCredentials` read the same DATABASE_* env vars the app uses
 *   (`drizzle-config.module.ts`). `drizzle-kit generate` is OFFLINE (diffs
 *   against the journal snapshots, no DB connection); credentials are only
 *   exercised by `pull` / `push` / `studio`, so run those with the env
 *   exported (e.g. `env $(grep -v '^#' .env | xargs) pnpm drizzle-kit pull`).
 */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/@app/*/*/infrastructure/drizzle/*.schema.ts',
  out: './src/database/migrations/drizzle',
  dbCredentials: {
    host: process.env.DATABASE_HOST ?? 'localhost',
    port: Number(process.env.DATABASE_PORT ?? 5432),
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
    database: process.env.DATABASE_SCHEMA ?? '',
    ssl: false,
  },
});
