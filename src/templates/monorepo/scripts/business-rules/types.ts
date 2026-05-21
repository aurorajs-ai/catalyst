/**
 * Shared types for business-rules tooling.
 *
 * The catalog lives at `cliter/<bc>/business-rules/<aggregate>.md`. Each file has a
 * file-level frontmatter (validated against `docs/business-rules/_schema.json`) and a
 * body containing one section per rule. Rule-level metadata is parsed from the body.
 */

export type RuleState = 'active' | 'derogated' | 'proposed';
export type RuleSeverity = 'blocking' | 'informational';

export interface FileFrontmatter {
  bounded_contexts: string[];
  aggregates: string[];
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

export interface ParsedFile {
  filePath: string;
  relativePath: string;
  frontmatter: FileFrontmatter;
  rules: ParsedRule[];
}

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
  byPath: Array<{ pattern: string; ruleIds: string[] }>;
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
}
