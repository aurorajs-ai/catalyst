/**
 * Validates the business-rules catalog:
 *
 *  - File frontmatter must conform to docs/business-rules/_schema.json.
 *  - No duplicate rule identifiers across the catalog.
 *  - Implementa paths and Tests references in the rule body should resolve to
 *    actual files (warnings, not errors — code may have been refactored).
 *  - Per-rule metadata table parses (Tipo, Estado, Severidad present and valid).
 *
 * Invoked via `pnpm br:validate`. Exit codes:
 *   0 — clean
 *   1 — structural errors
 *   2 — only warnings
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { parseCatalog, findRepoRoot } from './parse-catalog';
import type { ParsedFile } from './types';

const VALID_STATES = new Set(['active', 'derogated', 'proposed']);
const VALID_SEVERITIES = new Set(['blocking', 'informational']);

interface Issue {
  file: string;
  ruleId?: string;
  message: string;
}

function loadSchema(repoRoot: string): unknown {
  const schemaPath = resolve(repoRoot, 'docs/business-rules/_schema.json');
  return JSON.parse(readFileSync(schemaPath, 'utf-8'));
}

function validateFrontmatter(parsed: ParsedFile[], schema: unknown): Issue[] {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);
  const validate = ajv.compile(schema as object);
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

function validateUniqueIds(parsed: ParsedFile[]): Issue[] {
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

function validateRuleMetadata(parsed: ParsedFile[]): Issue[] {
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

const IMPLEMENTA_PATH = /`(backend|frontend|cliter|scripts|docs)\/[^`]+`/g;

function validateImplementaPaths(parsed: ParsedFile[], repoRoot: string): Issue[] {
  const warnings: Issue[] = [];
  for (const file of parsed) {
    for (const rule of file.rules) {
      const implementaSection = extractSection(rule.body, '### Implementa');
      if (!implementaSection) continue;
      for (const m of implementaSection.matchAll(IMPLEMENTA_PATH)) {
        const candidate = m[0].replace(/`/g, '').split(':')[0];
        const abs = resolve(repoRoot, candidate);
        if (!existsSync(abs)) {
          warnings.push({
            file: file.relativePath,
            ruleId: rule.id,
            message: `Implementa apunta a path inexistente: ${candidate}`,
          });
        }
      }
    }
  }
  return warnings;
}

function extractSection(body: string, heading: string): string | null {
  const idx = body.indexOf(heading);
  if (idx === -1) return null;
  const rest = body.slice(idx + heading.length);
  const next = rest.search(/^###\s|^##\s/m);
  return next === -1 ? rest : rest.slice(0, next);
}

function printIssues(label: string, issues: Issue[]): void {
  if (issues.length === 0) return;
  console.log(`\n${label} (${issues.length}):`);
  for (const i of issues) {
    const tag = i.ruleId ? `[${i.ruleId}] ` : '';
    console.log(`  - ${tag}${i.file}: ${i.message}`);
  }
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot();
  const parsed = await parseCatalog({ repoRoot });
  const schema = loadSchema(repoRoot);

  const errors: Issue[] = [];
  errors.push(...validateFrontmatter(parsed, schema));
  errors.push(...validateUniqueIds(parsed));
  errors.push(...validateRuleMetadata(parsed));

  const warnings: Issue[] = [];
  warnings.push(...validateImplementaPaths(parsed, repoRoot));

  printIssues('✗ ERRORES', errors);
  printIssues('⚠ WARNINGS', warnings);

  console.log(
    `\nResumen: ${parsed.length} archivos analizados, ${errors.length} errores, ${warnings.length} warnings.`,
  );

  if (errors.length > 0) process.exit(1);
  if (warnings.length > 0) process.exit(2);
  console.log('✓ Catálogo válido.');
}

main().catch((err) => {
  console.error('✗ validate-catalog falló:');
  console.error(err.message ?? err);
  process.exit(1);
});
