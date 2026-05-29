/**
 * Glob utilities shared by every catalog CLI. Centralizes the minimal glob →
 * regex translation (previously copy-pasted into both `check.ts` files) and the
 * glob-metachar test reused by `validate.ts` to skip existence-checking glob
 * patterns (fix #9) and by `check-core.ts` to match changed files against rule
 * `paths` patterns (fix #15 dedup).
 */
import type { CatalogIndex, IndexedRule } from './types';

/** Glob metacharacters: a candidate containing any of these is a pattern, not a concrete path. */
const GLOB_METACHARS = ['*', '?', '{', '}'] as const;

export { GLOB_METACHARS };

/**
 * True when the given path contains glob metacharacters (`* ? { }`). Concrete
 * paths (no metachars) are the only ones worth existence-checking; patterns are
 * skipped to avoid spurious "path inexistente" warnings (fix #9).
 */
export function hasGlobMetachars(candidate: string): boolean {
  return GLOB_METACHARS.some((metachar) => candidate.includes(metachar));
}

/**
 * Minimal glob → regex translation: `**` matches any path segments, `*` matches
 * within a single segment (no separator), `?` matches a single non-separator
 * character. All other regex metacharacters are escaped.
 */
export function globToRegex(glob: string): RegExp {
  let regexSource = '^';
  let index = 0;
  while (index < glob.length) {
    const char = glob[index];
    if (char === '*' && glob[index + 1] === '*') {
      regexSource += '.*';
      index += 2;
      if (glob[index] === '/') index++;
    } else if (char === '*') {
      regexSource += '[^/]*';
      index++;
    } else if (char === '?') {
      regexSource += '[^/]';
      index++;
    } else if ('.+()[]{}|^$\\'.includes(char)) {
      regexSource += '\\' + char;
      index++;
    } else {
      regexSource += char;
      index++;
    }
  }
  regexSource += '$';
  return new RegExp(regexSource);
}

/**
 * Returns the indexed rules whose declared `paths` patterns match any of the
 * given changed files. A pattern contributes its rule IDs once if at least one
 * changed path matches it.
 */
export function rulesByPath(
  index: CatalogIndex,
  paths: readonly string[],
): IndexedRule[] {
  const matchedIds = new Set<string>();
  for (const entry of index.byPath) {
    // Defense-in-depth: a well-formed index always satisfies this (so behavior
    // is byte-identical), but a caller that hands us an UNGUARDED index could
    // carry a malformed entry — `globToRegex(undefined)` would throw. Skip such
    // entries so the traversal degrades instead of crashing the caller.
    if (typeof entry.pattern !== 'string' || !Array.isArray(entry.ruleIds)) continue;
    const patternRegex = globToRegex(entry.pattern);
    for (const path of paths) {
      if (patternRegex.test(path)) {
        for (const ruleId of entry.ruleIds) matchedIds.add(ruleId);
        break;
      }
    }
  }
  const out: IndexedRule[] = [];
  for (const ruleId of matchedIds) {
    const rule = index.byId[ruleId];
    if (rule) out.push(rule);
  }
  return out;
}
