/**
 * One-time migration: moves every derogated rule of the catalog from its
 * aggregate file to its tombstone row (`_tombstones.md`), reading date,
 * change and successors from the rule's `### Derogación` note.
 *
 * A rule whose note yields no date or no change stays in place and is
 * listed, and the script exits 1: the fix is one line in the note (name the
 * change) and a re-run. The successors it extracts are a first draft — a note
 * that names two ids may name a related rule, not the replacement — so every
 * moved rule is printed for a person to review.
 *
 * Usage: npx tsx scripts/business-rules/migrate-tombstones.ts
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { extractSection, runCatalogMain } from '../_catalog-runtime';
import { findRepoRoot, parseCatalog } from './parse-catalog';
import {
  TOMBSTONE_FILE_NAME,
  appendTombstoneRows,
  removeRuleSection,
} from './tombstones';
import type { TombstoneRow } from './tombstones';

const ISO_DATE = /\d{4}-\d{2}-\d{2}/;
const ARCHIVE_PATH = /openspec\/changes\/archive\/[A-Za-z0-9._-]+\//;
const TASK_ID = /(?<![A-Za-z0-9-])T-\d+\b/;
const COMMIT = /commit\s+`([0-9a-f]{7,40})`/;
const RULE_ID = /BR-[A-Z0-9]+(?:-[A-Z0-9]+)*/g;

export type ExtractedDerogation = Omit<TombstoneRow, 'id' | 'title'> | { unresolved: string };

export function extractDerogation(ruleId: string, note: string): ExtractedDerogation {
  const derogatedOn = ISO_DATE.exec(note)?.[0];
  if (!derogatedOn) return { unresolved: 'la nota no tiene fecha ISO' };
  const change = ARCHIVE_PATH.exec(note)?.[0] ?? TASK_ID.exec(note)?.[0] ?? COMMIT.exec(note)?.[1];
  if (!change) {
    return {
      unresolved:
        'la nota no nombra el cambio (ruta de archive, T-<n> o commit `<sha>`); añádelo a la nota y relanza',
    };
  }
  const successors = [...new Set(note.match(RULE_ID) ?? [])].filter((id) => id !== ruleId);
  return { derogatedOn, change, successors };
}

export interface MigrationReport {
  moved: Array<{ row: TombstoneRow; file: string; firstSentence: string }>;
  unresolved: Array<{ id: string; file: string; reason: string }>;
}

function firstSentence(note: string): string {
  const flat = note.replace(/\s+/g, ' ').trim();
  const end = flat.search(/\.(\s|$)/);
  return end === -1 ? flat : flat.slice(0, end + 1);
}

export async function migrateCatalog(repoRoot: string): Promise<MigrationReport> {
  const report: MigrationReport = { moved: [], unresolved: [] };
  const rowsByTombstoneFile = new Map<string, TombstoneRow[]>();

  const files = (await parseCatalog({ repoRoot })).sort((a, b) =>
    a.relativePath.localeCompare(b.relativePath),
  );
  for (const file of files) {
    let content = readFileSync(file.filePath, 'utf-8');
    let changed = false;
    for (const rule of file.rules) {
      if (rule.state !== 'derogated') continue;
      const note = extractSection(rule.body, '### Derogación') ?? '';
      const extracted = extractDerogation(rule.id, note);
      if ('unresolved' in extracted) {
        report.unresolved.push({ id: rule.id, file: file.relativePath, reason: extracted.unresolved });
        continue;
      }
      const trimmed = removeRuleSection(content, rule.id);
      if (trimmed === null) continue;
      content = trimmed;
      changed = true;
      const row: TombstoneRow = { id: rule.id, title: rule.title, ...extracted };
      const tombstonePath = resolve(dirname(file.filePath), TOMBSTONE_FILE_NAME);
      rowsByTombstoneFile.set(tombstonePath, [...(rowsByTombstoneFile.get(tombstonePath) ?? []), row]);
      report.moved.push({ row, file: file.relativePath, firstSentence: firstSentence(note) });
    }
    if (changed) writeFileSync(file.filePath, content, 'utf-8');
  }

  for (const [tombstonePath, rows] of rowsByTombstoneFile) {
    const boundedContext = dirname(dirname(tombstonePath)).split('/').pop() ?? '';
    const existing = existsSync(tombstonePath) ? readFileSync(tombstonePath, 'utf-8') : null;
    writeFileSync(tombstonePath, appendTombstoneRows(existing, boundedContext, rows), 'utf-8');
  }
  return report;
}

async function main(): Promise<void> {
  const report = await migrateCatalog(findRepoRoot());
  for (const { row, file, firstSentence: sentence } of report.moved) {
    console.log(
      `✓ ${row.id} (${file}) · ${row.derogatedOn} · ${row.change} · sucesoras: ${row.successors.join(', ') || '—'}\n    ${sentence}`,
    );
  }
  console.log(`\nMovidas a lápida: ${report.moved.length}.`);
  if (report.unresolved.length > 0) {
    console.error(`\n✗ Sin mover (${report.unresolved.length}):`);
    for (const { id, file, reason } of report.unresolved) {
      console.error(`  - ${id} (${file}): ${reason}`);
    }
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  runCatalogMain(main, 'migrate-tombstones');
}
