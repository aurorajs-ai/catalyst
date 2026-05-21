/**
 * Catalog parser. Walks `cliter/<bc>/business-rules/*.md`, parses frontmatter
 * with gray-matter, and extracts per-rule metadata from the body using
 * regex over the canonical structure (heading + metadata table).
 *
 * Per-rule structure expected (see docs/business-rules/README.md):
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
 */
import fastGlob from 'fast-glob';
import matter from 'gray-matter';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import type { FileFrontmatter, ParsedFile, ParsedRule } from './types';

const RULE_HEADING_ALL = /^##\s+(BR-[A-Z0-9-]+)\s+—\s+(.+?)\s*$/gm;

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

function stripBackticks(s: string): string {
  return s.replace(/`/g, '').trim();
}

function normalizeFrontmatter(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...data };
  // gray-matter (js-yaml) auto-parses ISO dates into Date objects; the catalog
  // contract uses ISO date strings, so coerce back to YYYY-MM-DD.
  if (out.last_updated instanceof Date) {
    out.last_updated = out.last_updated.toISOString().slice(0, 10);
  }
  return out;
}

export interface ParseOptions {
  repoRoot: string;
}

export async function parseCatalog(opts: ParseOptions): Promise<ParsedFile[]> {
  const pattern = 'cliter/*/business-rules/*.md';
  const files = await fastGlob(pattern, {
    cwd: opts.repoRoot,
    absolute: true,
  });
  const out: ParsedFile[] = [];
  for (const filePath of files) {
    const raw = readFileSync(filePath, 'utf-8');
    const parsed = matter(raw);
    const frontmatter = normalizeFrontmatter(parsed.data) as FileFrontmatter;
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

export function findRepoRoot(startDir: string = process.cwd()): string {
  let dir = resolve(startDir);
  while (dir !== '/') {
    try {
      const pkgPath = resolve(dir, 'package.json');
      const raw = readFileSync(pkgPath, 'utf-8');
      const pkg = JSON.parse(raw);
      if (pkg.name === 'aurora-catalyst') return dir;
    } catch {
      // continue walking up
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(`Could not locate aurora repo root from ${startDir}`);
}
