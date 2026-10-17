import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const MONOREPO_BACKEND_APP = join(dirname(fileURLToPath(import.meta.url)), '..', '..', '..', '..', '..', 'backend', 'src', '@app');

/**
 * The names that would tie an artifact to a product: every bounded-context folder of the
 * monorepo backend, read when the test runs, plus the monorepo's own name. Throws when the
 * folder is missing, so the check can never pass against an empty list.
 */
export function productNames(): string[] {
  if (!existsSync(MONOREPO_BACKEND_APP)) {
    throw new Error(`The bounded-context folders are expected at ${MONOREPO_BACKEND_APP}`);
  }

  const contexts = readdirSync(MONOREPO_BACKEND_APP).filter((entry) =>
    statSync(join(MONOREPO_BACKEND_APP, entry)).isDirectory(),
  );
  if (contexts.length === 0) {
    throw new Error(`No bounded-context folder under ${MONOREPO_BACKEND_APP}`);
  }

  return [...contexts, 'aurora-catalyst'];
}

/** The first product name found in `text` as a whole word (`hub` does not match `github`), or undefined. */
export function findProductName(text: string, names: string[] = productNames()): string | undefined {
  return names.find((name) => new RegExp(`(?<![A-Za-z0-9_-])${name}(?![A-Za-z0-9_-])`, 'i').test(text));
}
