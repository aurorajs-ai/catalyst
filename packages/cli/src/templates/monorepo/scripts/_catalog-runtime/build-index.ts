/**
 * Shared index builders. The near-verbatim `buildIndex`/`buildHumanIndex` that
 * used to live in BOTH the BR and HR `generate-index.ts` collapse here (fix
 * #15). Per-catalog behavior is injected via callbacks:
 *
 *  - `readFields(frontmatter, relativePath)`: turns the (typed) frontmatter into
 *    the `IndexedRule` field set, or names the offending field on failure
 *    (fix #11 — `null`/absent normalized, the error message identifies WHICH
 *    field is invalid instead of a blanket "Frontmatter inválido").
 *  - `isFileInstalled(file, fields)`: catalog-specific inclusion predicate
 *    (HR's scope filter; BR returns a constant `true`).
 *  - `totalFilesMode`: BR counts every parsed file; HR counts only included ones.
 *
 * BYTE-EQUAL CONTRACT (the BR regression gate): the emitted JSON must keep the
 * exact top-level key order, the exact `IndexedRule` field order, and the exact
 * `JSON.stringify(index, null, 2) + '\n'` form; `buildHumanIndex` must emit
 * byte-identical lines. Do not reorder anything here.
 */
import { RULE_STATE } from './types';
import type {
  CatalogIndex,
  IndexedRule,
  ParsedFile,
} from './types';

/** Per-file field-reading result: either the usable fields or the offending field name. */
export interface IndexFields {
  bounded_contexts: string[];
  aggregates: string[];
  paths: string[];
  keywords: string[];
  last_updated: string;
}

export interface ReadFieldsOk {
  ok: true;
  fields: IndexFields;
}

export interface ReadFieldsError {
  ok: false;
  field: string;
}

export type ReadFieldsResult = ReadFieldsOk | ReadFieldsError;

/**
 * Reads the index-relevant fields from a parsed file's frontmatter. Returns a
 * discriminated result so `buildIndex` can surface WHICH field was invalid.
 */
export type FrontmatterToFields<TFrontmatter> = (
  frontmatter: TFrontmatter,
  relativePath: string,
) => ReadFieldsResult;

const TOTAL_FILES_MODE = {
  ALL_PARSED: 'all-parsed',
  INCLUDED: 'included',
} as const;

export type TotalFilesMode = (typeof TOTAL_FILES_MODE)[keyof typeof TOTAL_FILES_MODE];

export { TOTAL_FILES_MODE };

export interface BuildIndexOptions<TFrontmatter> {
  parsed: ParsedFile<TFrontmatter>[];
  readFields: FrontmatterToFields<TFrontmatter>;
  isFileInstalled: (file: ParsedFile<TFrontmatter>, fields: IndexFields) => boolean;
  totalFilesMode: TotalFilesMode;
}

export interface HumanIndexOptions {
  title: string;
  generateCmd: string;
}

export function buildIndex<TFrontmatter>(
  opts: BuildIndexOptions<TFrontmatter>,
): CatalogIndex {
  const byId: Record<string, IndexedRule> = {};
  const byBoundedContext: Record<string, string[]> = {};
  const byAggregate: Record<string, string[]> = {};
  const byKeyword: Record<string, string[]> = {};
  // byPath accumulates into a Map keyed by pattern (O(1) lookup) and is
  // materialized in first-seen insertion order — ES2015 guarantees Map
  // iteration follows insertion order, so this matches the previous
  // push-on-first-seen behavior exactly while dropping the O(n^2) .find() scan.
  const byPathMap = new Map<string, string[]>();
  let activeRules = 0;
  let derogatedRules = 0;
  let proposedRules = 0;
  let totalRules = 0;
  let includedFiles = 0;

  const errors: string[] = [];
  // Every collection below (byId, byBoundedContext, byAggregate, byKeyword,
  // byPathMap) accumulates in file-parse order. That order comes from the
  // filesystem/glob and is NOT stable across machines or runs, so serializing
  // it verbatim produced a non-deterministic index — a fresh `br:generate`
  // reordered thousands of lines and the CI "index in sync" check could never
  // pass. Sorting the parsed files by their relative path (a stable, unique
  // key) once here makes the whole serialized index reproducible.
  const parsedFiles = [...opts.parsed].sort((a, b) =>
    a.relativePath.localeCompare(b.relativePath),
  );
  for (const file of parsedFiles) {
    const result = opts.readFields(file.frontmatter, file.relativePath);
    if (!result.ok) {
      errors.push(`Campo '${result.field}' inválido en ${file.relativePath}`);
      continue;
    }
    const fields = result.fields;
    if (!opts.isFileInstalled(file, fields)) {
      continue;
    }
    includedFiles++;
    for (const rule of file.rules) {
      if (byId[rule.id]) {
        errors.push(
          `ID duplicado ${rule.id} en ${file.relativePath} y ${byId[rule.id].filePath}`,
        );
        continue;
      }
      const indexed: IndexedRule = {
        id: rule.id,
        title: rule.title,
        filePath: file.relativePath,
        bounded_contexts: fields.bounded_contexts,
        aggregates: fields.aggregates,
        paths: fields.paths,
        keywords: fields.keywords,
        state: rule.state,
        severity: rule.severity,
        last_updated: fields.last_updated,
      };
      byId[rule.id] = indexed;
      totalRules++;
      if (rule.state === RULE_STATE.ACTIVE) activeRules++;
      else if (rule.state === RULE_STATE.DEROGATED) derogatedRules++;
      else if (rule.state === RULE_STATE.PROPOSED) proposedRules++;

      for (const boundedContext of fields.bounded_contexts) {
        (byBoundedContext[boundedContext] ??= []).push(rule.id);
      }
      for (const aggregate of fields.aggregates) {
        (byAggregate[aggregate] ??= []).push(rule.id);
      }
      for (const keyword of fields.keywords) {
        (byKeyword[keyword.toLowerCase()] ??= []).push(rule.id);
      }
      for (const pattern of fields.paths) {
        const existing = byPathMap.get(pattern);
        if (existing) {
          existing.push(rule.id);
        } else {
          byPathMap.set(pattern, [rule.id]);
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Errores al construir el índice:\n  - ${errors.join('\n  - ')}`);
  }

  const byPath = Array.from(byPathMap, ([pattern, ruleIds]) => ({ pattern, ruleIds }));
  const totalFiles =
    opts.totalFilesMode === TOTAL_FILES_MODE.ALL_PARSED ? opts.parsed.length : includedFiles;

  return {
    generatedAt: new Date().toISOString(),
    totalFiles,
    totalRules,
    activeRules,
    derogatedRules,
    proposedRules,
    byId,
    byBoundedContext,
    byAggregate,
    byKeyword,
    byPath,
  };
}

export function buildHumanIndex(index: CatalogIndex, opts: HumanIndexOptions): string {
  const lines: string[] = [];
  lines.push(`# ${opts.title}`);
  lines.push('');
  lines.push(
    `> Generado automáticamente. **No editar a mano**. Regenera con \`pnpm ${opts.generateCmd}\`.`,
  );
  lines.push('');
  lines.push(`- Generado: \`${index.generatedAt}\``);
  lines.push(`- Reglas totales: **${index.totalRules}**`);
  lines.push(`  - Activas: ${index.activeRules}`);
  lines.push(`  - Derogadas: ${index.derogatedRules}`);
  lines.push(`  - Propuestas: ${index.proposedRules}`);
  lines.push(`- Archivos: ${index.totalFiles}`);
  lines.push('');
  lines.push('## Catálogo');
  lines.push('');
  lines.push('| ID | Título | BCs | Agregados | Estado | Severidad | Last updated | Archivo |');
  lines.push('| -- | ------ | --- | --------- | ------ | --------- | ------------ | ------- |');
  const sorted = Object.values(index.byId).sort((a, b) => a.id.localeCompare(b.id));
  const liveRules = sorted.filter((rule) => !rule.tombstone);
  const tombstones = sorted.flatMap((rule) =>
    rule.tombstone ? [{ rule, tombstone: rule.tombstone }] : [],
  );
  for (const rule of liveRules) {
    const boundedContexts = rule.bounded_contexts.join(', ');
    const aggregates = rule.aggregates.map((aggregate) => aggregate.split('/').pop()).join(', ');
    lines.push(
      `| \`${rule.id}\` | ${rule.title} | ${boundedContexts} | ${aggregates} | \`${rule.state}\` | \`${rule.severity}\` | ${rule.last_updated} | [link](../../${rule.filePath}) |`,
    );
  }
  lines.push('');
  if (tombstones.length > 0) {
    lines.push('## Lápidas');
    lines.push('');
    lines.push('| ID | Título | Derogada | Cambio | Sucesoras | Archivo |');
    lines.push('| -- | ------ | -------- | ------ | --------- | ------- |');
    for (const { rule, tombstone } of tombstones) {
      const { derogatedOn, change, successors } = tombstone;
      const title = rule.title.replace(/\|/g, '\\|');
      lines.push(
        `| \`${rule.id}\` | ${title} | ${derogatedOn} | \`${change}\` | ${successors.join(', ') || '—'} | [link](../../${rule.filePath}) |`,
      );
    }
    lines.push('');
  }
  return lines.join('\n');
}
