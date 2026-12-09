/**
 * Shared catalog validation harness. The AJV frontmatter check, unique-id
 * check, rule-metadata check, `extractSection`, and `validateImplementaPaths`
 * used to be copy-pasted into both BR and HR `validate-catalog.ts` (fix #15);
 * they live here once. Catalog-specific validators are injected via
 * `extraChecks` (BR has none today; HR adds scope-vs-location ERROR and
 * hyphen-heading WARN).
 *
 * Fixes landed here:
 *  - #8: `extractSection` matches a line-anchored heading boundary, so
 *    `### Implementación` no longer mis-bounds `### Implementa`.
 *  - #9: `validateImplementaPaths` skips candidates that are glob patterns
 *    (`hasGlobMetachars`), existence-checking only concrete paths.
 *  - #17: VALID_STATES/VALID_SEVERITIES are built from
 *    `Object.values(RULE_STATE)`/`Object.values(RULE_SEVERITY)`, one source of
 *    truth — adding a state to the const map never touches this validator.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { parseCatalog } from './parse';
import { findRepoRoot } from './repo-root';
import { hasGlobMetachars } from './glob';
import { RULE_STATE, RULE_SEVERITY } from './types';
import type { ParsedFile } from './types';

const VALID_STATES = new Set<string>(Object.values(RULE_STATE));
const VALID_SEVERITIES = new Set<string>(Object.values(RULE_SEVERITY));

const ISSUE_SEVERITY = {
  ERROR: 'error',
  WARNING: 'warning',
} as const;

export type IssueSeverity = (typeof ISSUE_SEVERITY)[keyof typeof ISSUE_SEVERITY];

export { ISSUE_SEVERITY };

export interface Issue {
  file: string;
  ruleId?: string;
  message: string;
  /** Defaults to `error` when omitted; extra checks set `warning` for non-blocking diagnostics. */
  severity?: IssueSeverity;
}

/** Catalog-specific validator: receives the parsed catalog, returns issues. */
export type ExtraCheck = (parsed: ParsedFile[], repoRoot: string) => Issue[];

export interface ValidateOptions {
  /** Path to the catalog `_schema.json`, relative to repo root. */
  schema: string;
  /** Glob patterns for the catalog markdown files. */
  globs: string[];
  /** Catalog-specific validators (e.g. HR scope-vs-location ERROR, hyphen-heading WARN). */
  extraChecks?: ExtraCheck[];
}

interface LoadedSchema {
  ajv: Ajv;
  schema: object;
}

/**
 * Reads the catalog schema and, when present, its shared base schema, wiring
 * the base into AJV BEFORE compiling so a cross-file `$ref` resolves
 * (draft-07). The base is conventionally `docs/_catalog-schema-base.json` and
 * its `$id` is used as the AJV registration key.
 */
function loadSchema(repoRoot: string, schemaPath: string): LoadedSchema {
  const absoluteSchemaPath = resolve(repoRoot, schemaPath);
  const schema = JSON.parse(readFileSync(absoluteSchemaPath, 'utf-8')) as object;
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);

  const basePath = resolve(dirname(absoluteSchemaPath), '..', '_catalog-schema-base.json');
  if (existsSync(basePath)) {
    const baseSchema = JSON.parse(readFileSync(basePath, 'utf-8')) as { $id?: string };
    if (typeof baseSchema.$id === 'string') {
      ajv.addSchema(baseSchema, baseSchema.$id);
    } else {
      ajv.addSchema(baseSchema);
    }
  }
  return { ajv, schema };
}

export function validateFrontmatter(parsed: ParsedFile[], loaded: LoadedSchema): Issue[] {
  const validate = loaded.ajv.compile(loaded.schema);
  const issues: Issue[] = [];
  for (const file of parsed) {
    const ok = validate(file.frontmatter);
    if (!ok && validate.errors) {
      for (const err of validate.errors) {
        issues.push({
          file: file.relativePath,
          message: `frontmatter ${err.instancePath} ${err.message ?? ''}`.trim(),
        });
      }
    }
  }
  return issues;
}

export function validateUniqueIds(parsed: ParsedFile[]): Issue[] {
  const seen = new Map<string, string>();
  const issues: Issue[] = [];
  for (const file of parsed) {
    for (const rule of file.rules) {
      const prior = seen.get(rule.id);
      if (prior) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: `ID duplicado (también en ${prior})`,
        });
      } else {
        seen.set(rule.id, file.relativePath);
      }
    }
  }
  return issues;
}

export function validateRuleMetadata(parsed: ParsedFile[]): Issue[] {
  const issues: Issue[] = [];
  for (const file of parsed) {
    for (const rule of file.rules) {
      if (!rule.state) {
        issues.push({ file: file.relativePath, ruleId: rule.id, message: 'Estado ausente' });
      } else if (!VALID_STATES.has(rule.state)) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: `Estado desconocido: ${rule.state}`,
        });
      }
      if (!rule.severity) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: 'Severidad ausente',
        });
      } else if (!VALID_SEVERITIES.has(rule.severity)) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: `Severidad desconocida: ${rule.severity}`,
        });
      }
    }
  }
  return issues;
}

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts the body of a `### <heading>` section: from the line AFTER the
 * matched heading up to the next `###`/`##` heading or end of body. The heading
 * is matched line-anchored (`^<heading>\s*$`) so `### Implementa` no longer
 * mis-bounds `### Implementación` (fix #8).
 */
export function extractSection(body: string, heading: string): string | null {
  const headingRegex = new RegExp(`^${escapeRegex(heading)}\\s*$`, 'm');
  const headingMatch = headingRegex.exec(body);
  if (headingMatch === null || headingMatch.index === undefined) return null;
  const sectionStart = headingMatch.index + headingMatch[0].length;
  const rest = body.slice(sectionStart);
  const next = rest.search(/^###\s|^##\s/m);
  return next === -1 ? rest : rest.slice(0, next);
}

const IMPLEMENTA_PATH = /`(backend|frontend|blueprint|scripts|docs)\/[^`]+`/g;

export function validateImplementaPaths(parsed: ParsedFile[], repoRoot: string): Issue[] {
  const warnings: Issue[] = [];
  for (const file of parsed) {
    for (const rule of file.rules) {
      const implementaSection = extractSection(rule.body, '### Implementa');
      if (!implementaSection) continue;
      for (const match of implementaSection.matchAll(IMPLEMENTA_PATH)) {
        const candidate = match[0].replace(/`/g, '').split(':')[0];
        // Skip glob patterns: only concrete paths are worth existence-checking (fix #9).
        if (hasGlobMetachars(candidate)) continue;
        const abs = resolve(repoRoot, candidate);
        if (!existsSync(abs)) {
          warnings.push({
            file: file.relativePath,
            ruleId: rule.id,
            message: `Implementa apunta a path inexistente: ${candidate}`,
            severity: ISSUE_SEVERITY.WARNING,
          });
        }
      }
    }
  }
  return warnings;
}

function printIssues(label: string, issues: Issue[]): void {
  if (issues.length === 0) return;
  console.log(`\n${label} (${issues.length}):`);
  for (const issue of issues) {
    const tag = issue.ruleId ? `[${issue.ruleId}] ` : '';
    console.log(`  - ${tag}${issue.file}: ${issue.message}`);
  }
}

function isWarning(issue: Issue): boolean {
  return issue.severity === ISSUE_SEVERITY.WARNING;
}

/**
 * Runs the full catalog validation and RETURNS the exit code (0 clean, 1
 * structural errors, 2 only warnings). The leaf script converts this to
 * `process.exit` via the CLI wrapper; this keeps the validator pure and
 * testable.
 */
export async function runCatalogValidation(opts: ValidateOptions): Promise<number> {
  const repoRoot = findRepoRoot();
  const parsed = await parseCatalog({ repoRoot, globs: opts.globs });
  const loaded = loadSchema(repoRoot, opts.schema);

  const errors: Issue[] = [];
  const warnings: Issue[] = [];

  errors.push(...validateFrontmatter(parsed, loaded));
  errors.push(...validateUniqueIds(parsed));
  errors.push(...validateRuleMetadata(parsed));
  warnings.push(...validateImplementaPaths(parsed, repoRoot));

  for (const extraCheck of opts.extraChecks ?? []) {
    for (const issue of extraCheck(parsed, repoRoot)) {
      if (isWarning(issue)) warnings.push(issue);
      else errors.push(issue);
    }
  }

  printIssues('✗ ERRORES', errors);
  printIssues('⚠ WARNINGS', warnings);

  console.log(
    `\nResumen: ${parsed.length} archivos analizados, ${errors.length} errores, ${warnings.length} warnings.`,
  );

  if (errors.length > 0) return 1;
  if (warnings.length > 0) return 2;
  console.log('✓ Catálogo válido.');
  return 0;
}
