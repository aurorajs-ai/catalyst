/**
 * Tombstones of derogated Business Rules: one row per rule in
 * `blueprint/<bc>/business-rules/_tombstones.md`. A derogated rule leaves its
 * aggregate file and keeps only its id (reserved), title, derogation date, the
 * derogating change and its successors. The format lives in
 * `.claude/skills/catalyst-business-rules-guard/references/format.md`.
 */
import fastGlob from 'fast-glob';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { RULE_STATE } from '../_catalog-runtime';
import type { CatalogIndex, IndexedRule } from '../_catalog-runtime';

export const TOMBSTONE_FILE_NAME = '_tombstones.md';

/** The aggregate files: the tombstone file is excluded so it never reaches the frontmatter schema. */
export const BR_RULE_GLOBS = [
  'blueprint/*/business-rules/*.md',
  `!blueprint/*/business-rules/${TOMBSTONE_FILE_NAME}`,
];

export const BR_TOMBSTONE_GLOB = `blueprint/*/business-rules/${TOMBSTONE_FILE_NAME}`;

export interface TombstoneRow {
  id: string;
  title: string;
  derogatedOn: string;
  change: string;
  successors: string[];
}

export interface MalformedTombstoneLine {
  line: number;
  text: string;
}

export interface TombstoneFile {
  /** Repo-relative path of the tombstone file. */
  relativePath: string;
  /** The bounded context of the directory the file lives in. */
  boundedContext: string;
  rows: TombstoneRow[];
}

const CELL_COUNT = 5;
const UNESCAPED_PIPE = /(?<!\\)\|/;
const NO_SUCCESSORS = '—';

function splitCells(line: string): string[] {
  return line
    .trim()
    .split(UNESCAPED_PIPE)
    .slice(1, -1)
    .map((cell) => cell.trim());
}

function isSeparatorRow(line: string): boolean {
  return /^\|[\s:|-]+\|$/.test(line.trim());
}

/**
 * Reads the rows of the tombstone table. A table line that does not have the
 * five cells is returned in `malformed`, never dropped, so the validator can
 * name it. The header row is the one starting with the `ID` column.
 */
export function parseTombstoneTable(text: string): {
  rows: TombstoneRow[];
  malformed: MalformedTombstoneLine[];
} {
  const rows: TombstoneRow[] = [];
  const malformed: MalformedTombstoneLine[] = [];
  const lines = text.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim().startsWith('|') || isSeparatorRow(line)) continue;
    const cells = splitCells(line);
    if (cells[0] === 'ID') continue;
    if (cells.length !== CELL_COUNT) {
      malformed.push({ line: i + 1, text: line });
      continue;
    }
    const [id, title, derogatedOn, change, successors] = cells;
    rows.push({
      id,
      title: title.replace(/\\\|/g, '|'),
      derogatedOn,
      change: change.replace(/`/g, ''),
      successors:
        successors === NO_SUCCESSORS
          ? []
          : successors
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
    });
  }
  return { rows, malformed };
}

export async function loadTombstoneFiles(repoRoot: string): Promise<TombstoneFile[]> {
  const paths = await fastGlob(BR_TOMBSTONE_GLOB, { cwd: repoRoot, absolute: true });
  return paths.map((absolute) => {
    const relativePath = relative(repoRoot, absolute);
    return {
      relativePath,
      boundedContext: relativePath.split('/')[1],
      rows: parseTombstoneTable(readFileSync(absolute, 'utf-8')).rows,
    };
  });
}

function toIndexedRule(row: TombstoneRow, file: TombstoneFile): IndexedRule {
  return {
    id: row.id,
    title: row.title,
    filePath: file.relativePath,
    bounded_contexts: [file.boundedContext],
    aggregates: [],
    paths: [],
    keywords: [],
    state: RULE_STATE.DEROGATED,
    severity: '',
    last_updated: row.derogatedOn,
    tombstone: {
      derogatedOn: row.derogatedOn,
      change: row.change,
      successors: row.successors,
    },
  };
}

/**
 * Adds the tombstones to an index built from the aggregate files. They enter
 * `byId` only: the lookup maps route a reader to rules that govern something,
 * and a derogated rule governs nothing. Files are sorted so the result does
 * not depend on glob order.
 */
export function mergeTombstones(index: CatalogIndex, files: TombstoneFile[]): CatalogIndex {
  const byId: Record<string, IndexedRule> = { ...index.byId };
  const errors: string[] = [];
  let added = 0;
  const sorted = [...files].sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  for (const file of sorted) {
    for (const row of file.rows) {
      const prior = byId[row.id];
      if (prior) {
        errors.push(`ID duplicado ${row.id} en ${file.relativePath} y ${prior.filePath}`);
        continue;
      }
      byId[row.id] = toIndexedRule(row, file);
      added++;
    }
  }
  if (errors.length > 0) {
    throw new Error(`Errores al construir el índice:\n  - ${errors.join('\n  - ')}`);
  }
  return {
    ...index,
    totalRules: index.totalRules + added,
    derogatedRules: index.derogatedRules + added,
    byId,
  };
}
