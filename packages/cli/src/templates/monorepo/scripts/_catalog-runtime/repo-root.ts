/**
 * Locates the `aurora-catalyst` repo root by walking up from a start directory
 * until a `package.json` with `name === 'aurora-catalyst'` is found.
 *
 * Shared by every catalog CLI so that paths resolve identically regardless of
 * the process working directory.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function readPackageName(dir: string): string | null {
  try {
    const pkgPath = resolve(dir, 'package.json');
    const raw = readFileSync(pkgPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed === 'object' && parsed !== null && 'name' in parsed) {
      const name = (parsed as { name: unknown }).name;
      return typeof name === 'string' ? name : null;
    }
    return null;
  } catch {
    // No package.json here (or unreadable): keep walking up.
    return null;
  }
}

export function findRepoRoot(startDir: string = process.cwd()): string {
  let dir = resolve(startDir);
  while (dir !== '/') {
    if (readPackageName(dir) === 'aurora-catalyst') return dir;
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`Could not locate aurora repo root from ${startDir}`);
}
