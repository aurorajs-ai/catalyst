/**
 * Detects schema↔snapshot drift WITHOUT touching the database
 * (harden-drizzle-migration-workflow, D3 + CI gate D6).
 *
 * `drizzle-kit generate` is offline (diffs `*.schema.ts` against the last
 * snapshot only) — so a "probe" generate is a safe, DB-less drift check:
 *
 *   - No drift  → drizzle-kit prints "No schema changes" and writes NO folder
 *                 under `src/database/migrations/drizzle/` → exit 0.
 *   - Drift     → drizzle-kit writes a new migration folder (unambiguous
 *                 diff) OR exits with code 2 asking interactive hints
 *                 (ambiguous diff, e.g. a rename) → exit 1 either way.
 *
 * The probe folder (if any got created) is ALWAYS removed before this script
 * exits — success, drift, or crash — via try/finally (this repo's equivalent
 * of a shell `trap`), so a dead run never leaves garbage in the migrations
 * directory.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const BACKEND_ROOT = fileURLToPath(new URL('../..', import.meta.url));
const MIGRATIONS_DIR = join(BACKEND_ROOT, 'src', 'database', 'migrations', 'drizzle');
const PROBE_NAME = 'db-check-drift-probe';

function listEntries(): string[] {
  return existsSync(MIGRATIONS_DIR) ? readdirSync(MIGRATIONS_DIR) : [];
}

function main(): void {
  const entriesBefore = new Set(listEntries());
  let newEntries: string[] = [];

  try {
    const result = spawnSync(
      'pnpm',
      ['exec', 'drizzle-kit', 'generate', '--name', PROBE_NAME],
      { cwd: BACKEND_ROOT, encoding: 'utf-8' },
    );

    newEntries = listEntries().filter((entry) => !entriesBefore.has(entry));
    const hadInteractiveHints = result.status === 2;
    const hasDrift = newEntries.length > 0 || hadInteractiveHints;

    if (hasDrift) {
      console.error(
        '[db:check] Drift detectado: hay cambios en *.schema.ts sin migración generada.',
      );
      if (result.stdout) console.error(result.stdout);
      if (result.stderr) console.error(result.stderr);
      console.error('[db:check] Ejecuta `pnpm db:generate --name <descriptivo>` y commitea la migración.');
      process.exitCode = 1;
      return;
    }

    if (result.status !== 0) {
      console.error(`[db:check] drizzle-kit generate salió con código inesperado ${result.status}.`);
      if (result.stdout) console.error(result.stdout);
      if (result.stderr) console.error(result.stderr);
      process.exitCode = result.status ?? 1;
      return;
    }

    console.log('[db:check] Sin drift: *.schema.ts está alineado con el snapshot.');
  } finally {
    for (const entry of newEntries) {
      rmSync(join(MIGRATIONS_DIR, entry), { recursive: true, force: true });
    }
  }
}

main();
