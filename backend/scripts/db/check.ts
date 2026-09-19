/**
 * Detects schema↔snapshot drift WITHOUT touching the database
 * (harden-drizzle-migration-workflow, D3 + CI gate D6).
 *
 * `drizzle-kit generate` is offline (diffs `*.schema.ts` against the last
 * snapshot only) — so a "probe" generate is a safe, DB-less drift check:
 *
 *   - No drift  → drizzle-kit prints "No schema changes", exits 0, and writes
 *                 NO folder under `src/database/migrations/drizzle/`.
 *   - Drift     → drizzle-kit writes a new migration folder (unambiguous
 *                 diff) and/or exits with a non-zero status (e.g. code 2 for
 *                 interactive hints on an ambiguous diff, like a rename).
 *                 ANY non-zero exit is treated as drift, not just code 2 —
 *                 a probe that can't be interpreted safely must fail closed.
 *
 * The probe folder (if any got created) is removed via try/finally on the
 * normal exit paths (success, drift, crash inside `main()`). That is
 * best-effort, NOT a guarantee: a SIGINT/SIGTERM during the child process
 * bypasses `finally` entirely, so this script also sweeps orphaned probe
 * folders (`*_db-check-drift-probe`) left behind by a previous interrupted
 * run BEFORE snapshotting the "before" state, so they are never mistaken for
 * fresh drift.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const BACKEND_ROOT = join(import.meta.dirname, '..', '..');
const MIGRATIONS_DIR = join(BACKEND_ROOT, 'src', 'database', 'migrations', 'drizzle');
const PROBE_NAME = 'db-check-drift-probe';
const PROBE_SUFFIX = `_${PROBE_NAME}`;

function listEntries(): string[] {
  return existsSync(MIGRATIONS_DIR) ? readdirSync(MIGRATIONS_DIR) : [];
}

function sweepOrphanedProbeFolders(): void {
  const orphans = listEntries().filter((entry) => entry.endsWith(PROBE_SUFFIX));
  for (const orphan of orphans) {
    console.log(`[db:check] Limpiando carpeta sonda huérfana de una ejecución interrumpida: ${orphan}`);
    rmSync(join(MIGRATIONS_DIR, orphan), { recursive: true, force: true });
  }
}

function main(): void {
  sweepOrphanedProbeFolders();

  const entriesBefore = new Set(listEntries());
  let newEntries: string[] = [];

  try {
    const result = spawnSync(
      'pnpm',
      ['exec', 'drizzle-kit', 'generate', '--name', PROBE_NAME],
      { cwd: BACKEND_ROOT, encoding: 'utf-8', input: '' },
    );

    newEntries = listEntries().filter((entry) => !entriesBefore.has(entry));
    const hasDrift = newEntries.length > 0 || result.status !== 0;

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

    console.log('[db:check] Sin drift: *.schema.ts está alineado con el snapshot.');
  } finally {
    for (const entry of newEntries) {
      rmSync(join(MIGRATIONS_DIR, entry), { recursive: true, force: true });
    }
  }
}

main();
