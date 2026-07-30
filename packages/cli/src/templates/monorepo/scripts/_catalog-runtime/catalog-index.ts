/**
 * HOOK-flavored catalog-index helpers.
 *
 * These exist for the Claude Code hooks (PreToolUse / UserPromptSubmit) whose
 * documented failsafe contract is "NEVER block / NEVER crash on degraded input".
 * That contract is incompatible with `check-core.ts`'s `loadIndex`, which prints
 * a friendly message and `process.exit(1)` on a missing/corrupt index — fine for
 * an interactive CLI, fatal for a hook (a non-zero exit from a PreToolUse hook is
 * a BLOCK, and a non-zero from UserPromptSubmit loses the injection).
 *
 * So this module provides a SEPARATE, side-effect-free loader and a DEEP
 * structural guard. The guard validates not just that `byPath` is an array but
 * that every entry has the shape the glob matcher dereferences — the shallow
 * guards previously inlined in the hooks let a malformed `byPath` ENTRY (e.g.
 * `{ ruleIds: [...] }` with no `pattern`) through, and `globToRegex(undefined)`
 * then threw, turning the documented exit-0 failsafe into an exit-1 crash.
 */
import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import type { CatalogIndex, CatalogPathEntry } from './types';

/**
 * DEEP structural guard for an externally-loaded catalog index. Validates:
 *   - `byId` is a non-null object,
 *   - `byPath` is an array, AND
 *   - EVERY `byPath` entry has a string `pattern` and an array `ruleIds`.
 *
 * The last clause is the one the shallow inlined guards lacked. Without it a
 * malformed entry reaches `globToRegex(entry.pattern)` with `pattern: undefined`
 * and throws — defeating the hooks' failsafe. Narrowing here keeps the entire
 * `rulesByPath` traversal safe for any index this guard accepts.
 */
export function isCatalogIndex(value: unknown): value is CatalogIndex {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { byId?: unknown; byPath?: unknown };
  if (typeof candidate.byId !== 'object' || candidate.byId === null) return false;
  if (!Array.isArray(candidate.byPath)) return false;
  return candidate.byPath.every(isCatalogPathEntry);
}

function isCatalogPathEntry(value: unknown): value is CatalogPathEntry {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { pattern?: unknown; ruleIds?: unknown };
  return typeof candidate.pattern === 'string' && Array.isArray(candidate.ruleIds);
}

/**
 * HOOK failsafe loader: existsSync + readFileSync + JSON.parse + deep guard, all
 * wrapped so it NEVER throws and NEVER `process.exit`. Returns `null` on ANY
 * failure (missing file, unreadable, bad JSON, wrong/partial shape). This is the
 * loader hooks MUST use — do NOT reuse `check-core.ts`'s `loadIndex`, which
 * exits the process on the same failures.
 */
export function loadCatalogIndex(
  repoRoot: string,
  indexFileName: string,
): CatalogIndex | null {
  try {
    const indexPath = resolve(repoRoot, indexFileName);
    if (!existsSync(indexPath)) return null;
    const raw = readFileSync(indexPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (!isCatalogIndex(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Relativizes an absolute path against the repo root and normalizes backslashes
 * to forward slashes, so it can be matched against the anchored, repo-relative,
 * forward-slashed globs in a rule's `paths`. An already-relative path is
 * normalized and returned as-is. Centralizes the logic the two PreToolUse hooks
 * each inlined (and could drift on).
 */
export function toRepoRelative(repoRoot: string, absPath: string): string {
  const candidate = isAbsolute(absPath) ? relative(repoRoot, absPath) : absPath;
  return candidate.split('\\').join('/');
}
