/**
 * Types for harness-rules tooling.
 *
 * The catalog lives at `blueprint/harness-rules/<topic>.md` (core scope) or
 * `blueprint/<bc>/harness-rules/<topic>.md` (bc-bound / multi-bc scope). Each file
 * has file-level frontmatter (validated against `docs/harness-rules/_schema.json`)
 * and a body containing one section per rule.
 *
 * The generic structural types are shared with the business-rules catalog and live
 * in `../_catalog-runtime/types`; they are re-exported here so the HR scripts have
 * a single import surface. Only `HarnessScope` and `HrFrontmatter` are HR-specific.
 */
export type {
  RuleState,
  RuleSeverity,
  ParsedRule,
  ParsedFile,
  CatalogIndex,
  IndexedRule,
  RuleDetect,
} from '../_catalog-runtime/types';
import type { BaseFrontmatter, RuleDetect } from '../_catalog-runtime/types';

/**
 * Where a harness rule applies. ONE source of truth: `readHrFields` (the scope
 * enum guard) and the scope-vs-location validator (fix #4) both derive their
 * accepted values from this map. Adding a future scope is a single const edit.
 */
const HARNESS_SCOPE = {
  PROJECT: 'project',
  BC_BOUND: 'bc-bound',
  MULTI_BC: 'multi-bc',
} as const;

export type HarnessScope = (typeof HARNESS_SCOPE)[keyof typeof HARNESS_SCOPE];

export { HARNESS_SCOPE };

/**
 * HR-specific frontmatter: extends the shared `BaseFrontmatter`
 * (bounded_contexts, last_updated, keywords, paths — declared once, fix #17) and
 * adds the HR `scope`. `aggregates` is optional because most harness rules are
 * procedural and do not anchor to an aggregate.
 *
 * `scope` is typed as `HarnessScope` so consumers get autocomplete, but the
 * frontmatter is genuinely external YAML: `readHrFields` still guards membership
 * at runtime (honest boundary narrowing, NOT a fake ACL).
 */
export interface HrFrontmatter extends BaseFrontmatter {
  scope: HarnessScope;
  aggregates?: string[];
  /**
   * Optional mechanical content-detection contract. When declared (and the rule
   * is `state: active`), the write-time content-guard hook blocks a Write/Edit
   * whose target path matches `paths` and whose content contains `detect.pattern`
   * (literal substring). Most HR rules are semantic/advisory and omit it.
   *
   * Genuinely external YAML: `hrReadDetect` guards the shape at runtime (honest
   * boundary narrowing, NOT a fake ACL) before it reaches the index.
   */
  detect?: RuleDetect;
}
