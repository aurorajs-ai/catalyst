/**
 * Public surface of the shared catalog runtime. Catalog CLIs
 * (`scripts/business-rules/`, `scripts/harness-rules/`) import from here.
 */
export { findRepoRoot } from './repo-root';
export { normalizeFrontmatter } from './frontmatter';
export { parseCatalog, detectHyphenHeadings } from './parse';
export type { ParseCatalogOptions, HyphenHeading } from './parse';
export { globToRegex, rulesByPath, hasGlobMetachars, GLOB_METACHARS } from './glob';
export {
  isCatalogIndex,
  isSkillTriggerIndex,
  loadCatalogIndex,
  loadJsonIndex,
  toRepoRelative,
} from './catalog-index';
export { buildIndex, buildHumanIndex, TOTAL_FILES_MODE } from './build-index';
export type {
  BuildIndexOptions,
  HumanIndexOptions,
  FrontmatterToFields,
  ReadFieldsResult,
  ReadFieldsOk,
  ReadFieldsError,
  IndexFields,
  TotalFilesMode,
} from './build-index';
export {
  validateFrontmatter,
  validateUniqueIds,
  validateRuleMetadata,
  validateImplementaPaths,
  extractSection,
  runCatalogValidation,
  ISSUE_SEVERITY,
} from './validate';
export type { Issue, IssueSeverity, ValidateOptions, ExtraCheck } from './validate';
export {
  gitDiffFiles,
  workingTreeFiles,
  prFiles,
  parseCheckArgs,
  defaultBaseBranch,
  currentBranch,
  loadIndex,
  runCheck,
  CHECK_MODE,
} from './check-core';
export type {
  Args,
  CheckMode,
  CheckOptions,
  CheckMessages,
  ParseArgsOptions,
} from './check-core';
export { runCatalogMain } from './cli';
export {
  RULE_STATE,
  RULE_SEVERITY,
  RULE_PREFIX,
} from './types';
export type {
  RuleState,
  RuleSeverity,
  RulePrefix,
  BaseFrontmatter,
  ParsedRule,
  ParsedFile,
  IndexedRule,
  RuleTombstone,
  CatalogPathEntry,
  CatalogIndex,
  SkillTrigger,
  SkillTriggerIndex,
} from './types';
