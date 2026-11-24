/**
 * Validates the harness-rules catalog. The shared validation harness
 * (`../_catalog-runtime/validate`, fix #15) runs the AJV frontmatter check,
 * unique-id check, rule-metadata check and Implementa-path warnings; this script
 * shrinks to HR config (schema path + globs) plus two HR-specific `extraChecks`:
 *
 *  - `validateScopeLocation` (fix #4, ERROR): the DECLARED `scope` must agree
 *    with the file's physical location and `bounded_contexts`. `project` lives at
 *    the core path with no BC anchor; `bc-bound`/`multi-bc` must either live under
 *    `blueprint/<bc>/harness-rules/` or declare their bounded contexts.
 *  - `validateHyphenHeadings` (fix #2, WARNING): rule headings authored with a
 *    spaced ASCII hyphen instead of the canonical em-dash still PARSE (so a typo
 *    never silently drops a rule), but the deliberate em-dash convention
 *    (README) is nudged with a non-blocking warning.
 *
 * Every discovered file is validated regardless of BC install state: a
 * structurally invalid file must fail even if scope would filter it out of the
 * index at generate time.
 *
 * Invoked via `pnpm hr:validate`. Exit codes:
 *   0 — clean
 *   1 — structural errors
 *   2 — only warnings
 */
import {
  runCatalogValidation,
  runCatalogMain,
  detectHyphenHeadings,
  ISSUE_SEVERITY,
} from '../_catalog-runtime';
import type { Issue, ExtraCheck } from '../_catalog-runtime';
import type { ParsedFile } from '../_catalog-runtime';
import { HARNESS_SCOPE } from './types';

const HR_GLOBS = ['blueprint/harness-rules/*.md', 'blueprint/*/harness-rules/*.md'];

/** Reads `scope` from external YAML frontmatter, narrowing to a string or null. */
function readScope(frontmatter: ParsedFile['frontmatter']): string | null {
  const scope = (frontmatter as Record<string, unknown>).scope;
  return typeof scope === 'string' ? scope : null;
}

/** Reads `bounded_contexts` as a string array, defaulting to `[]` when absent/invalid. */
function readBoundedContexts(frontmatter: ParsedFile['frontmatter']): string[] {
  const value = (frontmatter as Record<string, unknown>).bounded_contexts;
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === 'string');
}

/** True when the file lives under `blueprint/<bc>/harness-rules/` (a BC-scoped location). */
function isBoundedContextLocation(relativePath: string): boolean {
  const segments = relativePath.split('/');
  return segments.length >= 3 && segments[0] === 'blueprint' && segments[2] === 'harness-rules';
}

/**
 * Fix #4: cross-checks the declared scope against the physical location and the
 * declared bounded contexts. Returns ERROR issues (default severity).
 */
const validateScopeLocation: ExtraCheck = (parsed: ParsedFile[]): Issue[] => {
  const issues: Issue[] = [];
  for (const file of parsed) {
    const scope = readScope(file.frontmatter);
    if (scope === null) continue; // missing/invalid scope is the AJV check's job.
    const atBcLocation = isBoundedContextLocation(file.relativePath);
    const boundedContexts = readBoundedContexts(file.frontmatter);

    if (scope === HARNESS_SCOPE.PROJECT && atBcLocation) {
      issues.push({
        file: file.relativePath,
        message:
          'scope: project debe vivir en blueprint/harness-rules/, no bajo blueprint/<bc>/harness-rules/.',
      });
      continue;
    }
    if (
      (scope === HARNESS_SCOPE.BC_BOUND || scope === HARNESS_SCOPE.MULTI_BC) &&
      !atBcLocation &&
      boundedContexts.length === 0
    ) {
      issues.push({
        file: file.relativePath,
        message: `scope: ${scope} en la ruta core debe declarar bounded_contexts o vivir bajo blueprint/<bc>/harness-rules/.`,
      });
    }
  }
  return issues;
};

/**
 * Fix #2: WARN (non-blocking) on rule headings authored with a spaced ASCII
 * hyphen. The em-dash is the documented canonical separator (README).
 */
const validateHyphenHeadings: ExtraCheck = (parsed: ParsedFile[]): Issue[] => {
  const issues: Issue[] = [];
  for (const file of parsed) {
    for (const rule of file.rules) {
      for (const heading of detectHyphenHeadings(rule.body)) {
        issues.push({
          file: file.relativePath,
          ruleId: heading.id,
          message:
            'Heading con guion ASCII; usa el em-dash canónico `—` (## <ID> — <título>).',
          severity: ISSUE_SEVERITY.WARNING,
        });
      }
    }
  }
  return issues;
};

async function main(): Promise<void> {
  const exitCode = await runCatalogValidation({
    schema: 'docs/harness-rules/_schema.json',
    globs: HR_GLOBS,
    extraChecks: [validateScopeLocation, validateHyphenHeadings],
  });
  process.exit(exitCode);
}

runCatalogMain(main, 'validate-catalog');
