/**
 * Tombstones of derogated Business Rules: one row per rule in
 * `blueprint/<bc>/business-rules/_tombstones.md`. A derogated rule leaves its
 * aggregate file and keeps only its id (reserved), title, derogation date, the
 * derogating change and its successors. The format lives in
 * `.claude/skills/catalyst-business-rules-guard/references/format.md`.
 */
import fastGlob from 'fast-glob';
import { readFileSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { RULE_STATE } from '../_catalog-runtime';
import type { CatalogIndex, IndexedRule, Issue, ParsedFile } from '../_catalog-runtime';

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
          : successors.split(',').map((successor) => successor.trim()),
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

const RULE_ID = /^BR-[A-Z0-9-]+$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ARCHIVE_CHANGE = /^openspec\/changes\/archive\/[A-Za-z0-9._-]+\/$/;
const TASK_CHANGE = /^T-\d+$/;
const COMMIT_CHANGE = /^[0-9a-f]{7,40}$/;

const MIGRATION_SCRIPT = 'scripts/business-rules/migrate-tombstones.ts';

function isValidDate(value: string): boolean {
  return ISO_DATE.test(value) && !Number.isNaN(Date.parse(value));
}

function isValidChange(value: string): boolean {
  return ARCHIVE_CHANGE.test(value) || TASK_CHANGE.test(value) || COMMIT_CHANGE.test(value);
}

function rowProblems(row: TombstoneRow): string[] {
  const problems: string[] = [];
  if (!RULE_ID.test(row.id)) problems.push(`id inválido: ${row.id}`);
  if (!isValidDate(row.derogatedOn)) problems.push(`fecha inválida: ${row.derogatedOn}`);
  if (!isValidChange(row.change)) {
    problems.push(
      `cambio inválido: ${row.change} (usa openspec/changes/archive/<nombre>/, T-<n> o un commit)`,
    );
  }
  for (const successor of row.successors) {
    if (!RULE_ID.test(successor)) {
      problems.push(`sucesora inválida: '${successor}' (usa ids de regla o —)`);
    }
  }
  return problems;
}

/**
 * The BR `extraChecks` entry: a tombstone id is never reused, an aggregate
 * file holds no derogated rule, and every tombstone row is well-formed. It
 * reads the tombstone files itself because the shared validator only parses
 * the aggregate globs.
 */
export function checkTombstones(parsed: ParsedFile[], repoRoot: string): Issue[] {
  const issues: Issue[] = [];
  const tombstoneFile = new Map<string, string>();

  const paths = fastGlob.sync(BR_TOMBSTONE_GLOB, { cwd: repoRoot }).sort();
  for (const relativePath of paths) {
    const { rows, malformed } = parseTombstoneTable(
      readFileSync(resolve(repoRoot, relativePath), 'utf-8'),
    );
    for (const line of malformed) {
      issues.push({
        file: relativePath,
        message: `fila malformada (línea ${line.line}, se esperan 5 columnas): ${line.text.trim()}`,
      });
    }
    for (const row of rows) {
      for (const problem of rowProblems(row)) {
        issues.push({ file: relativePath, ruleId: row.id, message: problem });
      }
      const prior = tombstoneFile.get(row.id);
      if (prior) {
        issues.push({
          file: relativePath,
          ruleId: row.id,
          message: `lápida duplicada (también en ${prior})`,
        });
      } else {
        tombstoneFile.set(row.id, relativePath);
      }
    }
  }

  for (const file of parsed) {
    for (const rule of file.rules) {
      const tombstonePath = tombstoneFile.get(rule.id);
      if (tombstonePath) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: `el id ya es una lápida en ${tombstonePath}; un id derogado no se reutiliza (sección en ${file.relativePath})`,
        });
      }
      if (rule.state === RULE_STATE.DEROGATED) {
        issues.push({
          file: file.relativePath,
          ruleId: rule.id,
          message: `una regla derogada vive como lápida, no como sección; muévela con \`npx tsx ${MIGRATION_SCRIPT}\``,
        });
      }
    }
  }
  return issues;
}
