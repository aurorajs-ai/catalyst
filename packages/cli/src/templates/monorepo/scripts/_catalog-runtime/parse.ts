/**
 * Generic catalog parser. Globs the given markdown patterns, parses frontmatter
 * with gray-matter, and extracts per-rule metadata from each body using regex
 * over the canonical structure (heading + metadata table).
 *
 * Per-rule structure expected:
 *
 *   ## <ID> — <title>
 *
 *   | Campo      | Valor              |
 *   | ---------- | ------------------ |
 *   | Tipo       | `<type>`           |
 *   | Estado     | `<state>`          |
 *   | Severidad  | `<severity>`       |
 *   | Origen     | <text>             |
 *   | Trigger en | <optional>         |
 *   | Efecto en  | <optional>         |
 *
 * Anything past the table belongs to the rule body until the next `## ` heading
 * or end of file.
 *
 * The heading regex is deliberately generic: it accepts any uppercase family
 * prefix (`BR-`, `HR-`, and future prefixes) so a single parser serves every
 * catalog.
 */
import fastGlob from 'fast-glob';
import matter from 'gray-matter';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { normalizeFrontmatter } from './frontmatter';
import { RULE_PREFIX } from './types';
import type { ParsedFile, ParsedRule } from './types';

// Family prefixes come from ONE place (RULE_PREFIX). Anchoring the heading to
// the known-prefix union (`BR|HR`) means a prose heading like
// `## API-V2 — foo` no longer matches as a phantom rule (fix #1): the prefix is
// not in the union. The separator accepts the canonical em-dash (`—`) OR a
// spaced ASCII hyphen (` - `) so a heading authored with the wrong dash still
// yields a rule (fix #2) instead of silently disappearing; the em-dash remains
// the documented canonical form (README), nudged by the hyphen-heading WARN.
function buildPrefixAlternation(): string {
  return Object.values(RULE_PREFIX).join('|');
}

function buildRuleHeadingRegex(): RegExp {
  const prefixes = buildPrefixAlternation();
  return new RegExp(`^##\\s+((?:${prefixes})-[A-Z0-9-]+)\\s+(?:—|-)\\s+(.+?)\\s*$`, 'gm');
}

const RULE_HEADING_ALL = buildRuleHeadingRegex();

/**
 * Detects rule headings written with a spaced ASCII hyphen (` - `) instead of
 * the canonical em-dash (`—`). Catalog validators use this to WARN (not error)
 * so the deliberate em-dash convention is nudged without breaking parsing.
 */
export interface HyphenHeading {
  id: string;
  title: string;
}

export function detectHyphenHeadings(body: string): HyphenHeading[] {
  const prefixes = buildPrefixAlternation();
  const hyphenHeadingRegex = new RegExp(
    `^##\\s+((?:${prefixes})-[A-Z0-9-]+)\\s+-\\s+(.+?)\\s*$`,
    'gm',
  );
  const out: HyphenHeading[] = [];
  for (const match of body.matchAll(hyphenHeadingRegex)) {
    out.push({ id: match[1], title: match[2] });
  }
  return out;
}

function parseMetadataTable(text: string): Record<string, string> {
  const tableMatch = text.match(/\|\s*Campo\s*\|\s*Valor\s*\|[\s\S]*?(?=\n\n|\n###|\n##|$)/);
  if (!tableMatch) return {};
  const lines = tableMatch[0].split('\n').filter((l) => l.trim().startsWith('|'));
  const rows = lines.slice(2);
  const out: Record<string, string> = {};
  for (const row of rows) {
    const cells = row
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 2) continue;
    const key = cells[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const value = cells.slice(1).join(' | ').replace(/^`|`$/g, '').trim();
    out[key] = value;
  }
  return out;
}

function stripBackticks(s: string): string {
  return s.replace(/`/g, '').trim();
}

function extractRulesFromBody(body: string): ParsedRule[] {
  const headings = Array.from(body.matchAll(RULE_HEADING_ALL)).map((m) => ({
    id: m[1],
    title: m[2],
    index: m.index ?? 0,
  }));
  const rules: ParsedRule[] = [];
  for (let i = 0; i < headings.length; i++) {
    const start = headings[i].index;
    const end = i + 1 < headings.length ? headings[i + 1].index : body.length;
    const section = body.slice(start, end);
    const meta = parseMetadataTable(section);
    // The metadata table inside each rule is written in Spanish on purpose
    // (Estado / Severidad / Origen / Trigger en / Efecto en); the JSON
    // index uses English keys because it is a structural artifact consumed by
    // tooling, never read directly by humans.
    rules.push({
      id: headings[i].id,
      title: headings[i].title,
      state: stripBackticks(meta['estado'] ?? ''),
      severity: stripBackticks(meta['severidad'] ?? ''),
      origin: meta['origen'] ?? '',
      triggerOn: meta['trigger en'] ?? undefined,
      effectOn: meta['efecto en'] ?? undefined,
      body: section,
    });
  }
  return rules;
}

export interface ParseCatalogOptions {
  repoRoot: string;
  globs: string[];
}

export async function parseCatalog<TFrontmatter = Record<string, unknown>>(
  opts: ParseCatalogOptions,
): Promise<ParsedFile<TFrontmatter>[]> {
  const files = await fastGlob(opts.globs, {
    cwd: opts.repoRoot,
    absolute: true,
  });
  const out: ParsedFile<TFrontmatter>[] = [];
  for (const filePath of files) {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = matter(raw);
    // Parse boundary: YAML frontmatter is genuinely external, untyped input.
    // The caller declares the expected shape via `TFrontmatter`; the catalog's
    // `_schema.json` (enforced by each validate-catalog.ts) is what guarantees
    // it at runtime. This is honest boundary narrowing — NOT a fake ACL over an
    // already-typed aggregate.
    const frontmatter = normalizeFrontmatter(parsed.data) as TFrontmatter;
    const rules = extractRulesFromBody(parsed.content);
    out.push({
      filePath,
      relativePath: relative(opts.repoRoot, filePath),
      frontmatter,
      rules,
    });
  }
  return out;
}
