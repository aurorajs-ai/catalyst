/**
 * Catalog-neutral structural types shared by every markdown rule catalog
 * (Business Rules, Harness Rules, and any future family).
 *
 * A catalog lives under `blueprint/.../<topic>.md`. Each file has file-level YAML
 * frontmatter (validated against a per-catalog `_schema.json`) and a body
 * containing one section per rule. Rule-level metadata is parsed from the body.
 *
 * Nothing here is coupled to a specific catalog: BR-specific or HR-specific
 * fields live in each catalog's own CLI types.
 */

const RULE_STATE = {
  ACTIVE: 'active',
  DEROGATED: 'derogated',
  PROPOSED: 'proposed',
} as const;

export type RuleState = (typeof RULE_STATE)[keyof typeof RULE_STATE];

const RULE_SEVERITY = {
  BLOCKING: 'blocking',
  INFORMATIONAL: 'informational',
} as const;

export type RuleSeverity = (typeof RULE_SEVERITY)[keyof typeof RULE_SEVERITY];

/**
 * Family prefixes for rule identifiers, ONE source of truth. The parser heading
 * regex (`parse.ts`) and the per-catalog rule-id matchers (`check-core.ts`)
 * derive their accepted prefixes from this map: adding a future family
 * (e.g. `SR-`) is a single const edit here.
 */
const RULE_PREFIX = {
  BR: 'BR',
  HR: 'HR',
} as const;

export type RulePrefix = (typeof RULE_PREFIX)[keyof typeof RULE_PREFIX];

export { RULE_STATE, RULE_SEVERITY, RULE_PREFIX };

/**
 * Frontmatter fields common to every catalog. Catalogs extend this with their
 * own required/optional fields (e.g. BR requires `aggregates`, HR adds `scope`).
 *
 * This is the REAL base now: BR's `FileFrontmatter` and HR's `HrFrontmatter`
 * both `extends BaseFrontmatter`, so these four fields are declared once.
 */
export interface BaseFrontmatter {
  bounded_contexts: string[];
  last_updated: string;
  keywords: string[];
  paths: string[];
}

export interface ParsedRule {
  id: string;
  title: string;
  state: RuleState | string;
  severity: RuleSeverity | string;
  origin: string;
  triggerOn?: string;
  effectOn?: string;
  body: string;
}

/**
 * A parsed catalog file. Generic over the frontmatter shape: callers that know
 * their catalog's frontmatter contract pass it as `TFrontmatter` and receive a
 * fully-typed result with no cast at the call site. The default keeps the file
 * usable as an untyped record for consumers that validate fields at runtime
 * (e.g. the HR generate-index, which narrows via type guards).
 */
export interface ParsedFile<TFrontmatter = Record<string, unknown>> {
  filePath: string;
  relativePath: string;
  frontmatter: TFrontmatter;
  rules: ParsedRule[];
}

/**
 * Optional mechanical content-detection contract carried by a rule into the
 * index. Only Harness Rules populate it today (the write-time content-guard
 * reads `byId[id].detect`); Business Rules never set it, so the key is omitted
 * from BR's serialized index and the byte-equal BR contract is preserved.
 */
export interface RuleDetect {
  pattern: string;
  message: string;
}

/**
 * Present only on the index entry of a derogated Business Rule that lives as a
 * tombstone row (`_tombstones.md`) instead of a section. Harness Rules never
 * set it, so HR's serialized index keeps its exact shape.
 */
export interface RuleTombstone {
  derogatedOn: string;
  change: string;
  successors: string[];
}

export interface IndexedRule {
  id: string;
  title: string;
  filePath: string;
  bounded_contexts: string[];
  aggregates: string[];
  paths: string[];
  keywords: string[];
  state: string;
  severity: string;
  last_updated: string;
  /**
   * Optional. Present only when the rule's source frontmatter declares a
   * `detect` block (HR mechanical-enforcement rules). Absent → no key emitted.
   */
  detect?: RuleDetect;
  /** Optional. Present only on a tombstone entry (`state` is `derogated`). */
  tombstone?: RuleTombstone;
}

export interface CatalogPathEntry {
  pattern: string;
  ruleIds: string[];
}

/**
 * `byAggregate` stays in the shared index shape even though HR rules are mostly
 * procedural and rarely anchor to an aggregate. Keeping it catalog-neutral is
 * simpler than a base+extension split and harmless: HR populates it with `[]`
 * and `hr:check` aggregate mode degrades gracefully (it reports "no rules"
 * rather than crashing). HR may anchor aggregate-specific rules later, at which
 * point this field is already in place.
 */
export interface CatalogIndex {
  generatedAt: string;
  totalFiles: number;
  totalRules: number;
  activeRules: number;
  derogatedRules: number;
  proposedRules: number;
  byId: Record<string, IndexedRule>;
  byBoundedContext: Record<string, string[]>;
  byAggregate: Record<string, string[]>;
  byKeyword: Record<string, string[]>;
  byPath: CatalogPathEntry[];
}

/**
 * Deliberately NOT `IndexedRule`/`CatalogIndex`: those carry a mandatory
 * `generatedAt`, which a deterministic, mirrored-to-scaffold file (D3 of
 * `inject-skill-triggers-on-prompt`) cannot have — a timestamp would diff on
 * every SessionStart and every scaffold copy. A skill only has three honest
 * fields; the other seven on `IndexedRule` (aggregates, paths, state,
 * severity, ...) would be meaningless filler for a skill.
 */
export interface SkillTrigger {
  name: string;
  path: string;
  triggers: string[];
}

export interface SkillTriggerIndex {
  skills: SkillTrigger[];
}
