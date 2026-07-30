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
import type { CatalogIndex, CatalogPathEntry, SkillTrigger, SkillTriggerIndex } from './types';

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
 * Generic HOOK failsafe loader: existsSync + readFileSync + JSON.parse + a
 * caller-supplied structural guard, all wrapped so it NEVER throws and NEVER
 * `process.exit`. Returns `null` on ANY failure (missing file, unreadable, bad
 * JSON, or a shape the guard rejects). Added by `inject-skill-triggers-on-prompt`
 * (D4) so the skill-trigger index shares this contract with BR/HR instead of
 * duplicating it — the shape differs (no `IndexedRule`/`CatalogIndex`,
 * deliberately: see `SkillTriggerIndex` in `types.ts`), the failsafe mechanism
 * does not.
 */
export function loadJsonIndex<T>(
  repoRoot: string,
  indexFileName: string,
  guard: (value: unknown) => value is T,
): T | null {
  try {
    const indexPath = resolve(repoRoot, indexFileName);
    if (!existsSync(indexPath)) return null;
    const raw = readFileSync(indexPath, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    if (!guard(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * HOOK failsafe loader for BR/HR catalogs, reimplemented on `loadJsonIndex`.
 * This is the loader hooks MUST use — do NOT reuse `check-core.ts`'s
 * `loadIndex`, which exits the process on the same failures.
 */
export function loadCatalogIndex(
  repoRoot: string,
  indexFileName: string,
): CatalogIndex | null {
  return loadJsonIndex(repoRoot, indexFileName, isCatalogIndex);
}

/**
 * Structural guard for the skill-trigger index (`.claude/skills-triggers-index.json`).
 * Validates `skills` is an array and every entry has a string `name`, a string
 * `path`, and a `triggers` array of strings — narrow enough that the scorer
 * below never dereferences an unexpected shape.
 */
export function isSkillTriggerIndex(value: unknown): value is SkillTriggerIndex {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { skills?: unknown };
  if (!Array.isArray(candidate.skills)) return false;
  return candidate.skills.every(isSkillTriggerEntry);
}

function isSkillTriggerEntry(value: unknown): value is SkillTrigger {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { name?: unknown; path?: unknown; triggers?: unknown };
  return (
    typeof candidate.name === 'string' &&
    typeof candidate.path === 'string' &&
    Array.isArray(candidate.triggers) &&
    candidate.triggers.every((t) => typeof t === 'string')
  );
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
