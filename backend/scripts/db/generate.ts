/**
 * Wrapper around `drizzle-kit generate` (harden-drizzle-migration-workflow,
 * D3) that makes the migration name MANDATORY.
 *
 * Bare `drizzle-kit generate` with no `--name` silently invents a random
 * nickname (e.g. `busy_mystique`) instead of failing — exactly the gap that
 * let an unnamed, unreviewable migration slip through in the original
 * incident this change repairs. This wrapper refuses to run without a name.
 *
 * Usage: `pnpm db:generate --name <descriptive-name>` (any extra drizzle-kit
 * flags are forwarded as-is).
 */
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BACKEND_ROOT = fileURLToPath(new URL('../..', import.meta.url));

function extractName(args: string[]): string | undefined {
  const equalsForm = args.find((arg) => arg.startsWith('--name='));
  if (equalsForm) {
    return equalsForm.slice('--name='.length);
  }

  const flagIndex = args.indexOf('--name');
  if (flagIndex !== -1 && typeof args[flagIndex + 1] === 'string') {
    return args[flagIndex + 1];
  }

  return undefined;
}

function main(): void {
  const args = process.argv.slice(2);
  const name = extractName(args);

  if (!name) {
    console.error(
      '[db:generate] Falta --name <descriptivo>. Ejemplo:\n' +
        '  pnpm db:generate --name add-invoice-tables\n' +
        'Sin nombre, drizzle-kit inventa un apodo aleatorio (p. ej. "busy_mystique")\n' +
        'que no comunica nada y complica el resync futuro.',
    );
    process.exitCode = 1;
    return;
  }

  const result = spawnSync('pnpm', ['exec', 'drizzle-kit', 'generate', ...args], {
    stdio: 'inherit',
    cwd: BACKEND_ROOT,
  });

  process.exitCode = result.status ?? 1;
}

main();
