/**
 * Generates `blueprint/harness-rules-index.json` and `docs/harness-rules/INDEX.md`
 * by walking the catalog. Fails (exit 1) on duplicate identifiers or malformed
 * frontmatter (the offending field is named, fix #11).
 *
 * Discovery globs both locations (see HR_GLOBS below):
 *   - core scope:              blueprint/harness-rules/<topic>.md
 *   - bc-bound / multi-bc:     blueprint/<bc>/harness-rules/<topic>.md
 *
 * The index-building and human-index logic lives in the shared catalog runtime
 * (`../_catalog-runtime/build-index`, fix #15): this script shrinks to
 * HR-specific config — the field reader, the scope-based inclusion predicate,
 * and the file writes — plus the shared `runCatalogMain` guard.
 *
 * Scope-based filtering (fix #4 — derived from DECLARED scope + bounded_contexts,
 * not silently from the physical path):
 *   - `project`:  always installed (core/global).
 *   - `bc-bound`: installed when the BC is installed — taken from the path
 *     `blueprint/<bc>/harness-rules/`, or from the sole declared BC otherwise.
 *   - `multi-bc`: installed ONLY when `bounded_contexts` is non-empty AND every
 *     declared BC is installed (fix #3 — an empty `bounded_contexts` must NOT be
 *     vacuously included via `[].every()`).
 *
 * Invoked via `pnpm hr:generate`.
 */
import { writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import {
  parseCatalog,
  findRepoRoot,
  buildIndex,
  buildHumanIndex,
  runCatalogMain,
  TOTAL_FILES_MODE,
} from '../_catalog-runtime';
import type { ReadFieldsResult, IndexFields, ParsedFile } from '../_catalog-runtime';
import { HARNESS_SCOPE } from './types';
import type { HrFrontmatter, HarnessScope, RuleDetect } from './types';

const HR_GLOBS = ['blueprint/harness-rules/*.md', 'blueprint/*/harness-rules/*.md'];

const VALID_SCOPES = new Set<string>(Object.values(HARNESS_SCOPE));

/** True only when `value` is an array of strings. */
function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

/**
 * Runtime guard for the optional `detect` frontmatter block. The frontmatter is
 * genuinely external YAML, so the shape is narrowed here (honest boundary
 * narrowing, NOT a fake ACL) before it is propagated to the index. A malformed
 * `detect` (missing/empty `pattern` or `message`) is treated as absent — the
 * schema validator (`hr:validate`) is the authority that fails the build; the
 * generator degrades silently rather than emitting a half-formed block.
 */
function hrReadDetect(detect: HrFrontmatter['detect']): RuleDetect | undefined {
  if (detect === undefined || detect === null) return undefined;
  const { pattern, message } = detect;
  if (typeof pattern !== 'string' || pattern.length === 0) return undefined;
  if (typeof message !== 'string' || message.length === 0) return undefined;
  return { pattern, message };
}

/**
 * Reads the HR index fields from the (typed) `HrFrontmatter`. The frontmatter is
 * still genuinely external YAML, so each field is guarded; on failure the
 * offending field is NAMED (fix #11 — `buildIndex` reports
 * `Campo '<name>' inválido` instead of a blanket "Frontmatter inválido").
 *
 * `aggregates` is normalized uniformly: both `null` (empty YAML key) and absent
 * become `[]` (fix #11), and `[]` is legal author intent ("procedural", fix #12).
 */
function hrReadFields(frontmatter: HrFrontmatter): ReadFieldsResult {
  if (!isStringArray(frontmatter.bounded_contexts)) {
    return { ok: false, field: 'bounded_contexts' };
  }
  if (!isStringArray(frontmatter.keywords)) {
    return { ok: false, field: 'keywords' };
  }
  if (!isStringArray(frontmatter.paths)) {
    return { ok: false, field: 'paths' };
  }
  if (typeof frontmatter.scope !== 'string' || !VALID_SCOPES.has(frontmatter.scope)) {
    return { ok: false, field: 'scope' };
  }
  if (typeof frontmatter.last_updated !== 'string') {
    return { ok: false, field: 'last_updated' };
  }
  const rawAggregates = frontmatter.aggregates;
  let aggregates: string[];
  if (rawAggregates === undefined || rawAggregates === null) {
    aggregates = [];
  } else if (isStringArray(rawAggregates)) {
    aggregates = rawAggregates;
  } else {
    return { ok: false, field: 'aggregates' };
  }
  return {
    ok: true,
    fields: {
      bounded_contexts: frontmatter.bounded_contexts,
      aggregates,
      paths: frontmatter.paths,
      keywords: frontmatter.keywords,
      last_updated: frontmatter.last_updated,
    },
  };
}

/** Extracts the `<bc>` segment from a `blueprint/<bc>/harness-rules/<topic>.md` path. */
function boundedContextFromPath(relativePath: string): string | null {
  const segments = relativePath.split('/');
  if (segments.length >= 3 && segments[0] === 'blueprint' && segments[2] === 'harness-rules') {
    return segments[1];
  }
  return null;
}

/**
 * Builds the HR inclusion predicate. Memoizes installed-BC lookups in a `Set`
 * populated lazily so the same `blueprint/<bc>` existence check collapses to one
 * syscall per distinct BC ([existsSync] fix). Inclusion is derived from the
 * DECLARED `scope` + `bounded_contexts` (fix #4), not the physical path alone.
 */
function makeHrIsFileInstalled(
  repoRoot: string,
): (file: ParsedFile<HrFrontmatter>, fields: IndexFields) => boolean {
  const installedCache = new Map<string, boolean>();

  function isBoundedContextInstalled(bc: string): boolean {
    const cached = installedCache.get(bc);
    if (cached !== undefined) return cached;
    const installed = existsSync(resolve(repoRoot, 'blueprint', bc));
    installedCache.set(bc, installed);
    return installed;
  }

  return (file: ParsedFile<HrFrontmatter>, fields: IndexFields): boolean => {
    const scope: HarnessScope = file.frontmatter.scope;
    if (scope === HARNESS_SCOPE.PROJECT) {
      // Core/global: always present, no BC anchor.
      return true;
    }
    if (scope === HARNESS_SCOPE.MULTI_BC) {
      // Fix #3: a non-empty declaration is required; `[].every()` is `true` and
      // would vacuously include a file that declares no BCs.
      if (fields.bounded_contexts.length === 0) return false;
      return fields.bounded_contexts.every((bc) => isBoundedContextInstalled(bc));
    }
    // bc-bound: prefer the BC from the physical path; fall back to the sole
    // declared BC. Either way installation is decided by the DECLARED BC, not by
    // path existence alone (fix #4).
    const bcFromPath = boundedContextFromPath(file.relativePath);
    if (bcFromPath !== null) {
      return isBoundedContextInstalled(bcFromPath);
    }
    if (fields.bounded_contexts.length === 1) {
      return isBoundedContextInstalled(fields.bounded_contexts[0]);
    }
    // A bc-bound rule at the core path with zero or many declared BCs is
    // ambiguous; the scope-vs-location validator flags it as an ERROR. Defend at
    // runtime by excluding it from the index.
    return false;
  };
}

function ensureDir(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot();
  // Fix #16: the generic is honored — frontmatter is typed as HrFrontmatter.
  const parsed = await parseCatalog<HrFrontmatter>({ repoRoot, globs: HR_GLOBS });
  const index = buildIndex<HrFrontmatter>({
    parsed,
    readFields: hrReadFields,
    isFileInstalled: makeHrIsFileInstalled(repoRoot),
    totalFilesMode: TOTAL_FILES_MODE.INCLUDED,
  });

  // Propagate the optional file-level `detect` block onto every rule the file
  // contains. Done as a post-build pass so the shared `buildIndex` stays
  // catalog-neutral and the BR index (which never declares `detect`) remains
  // byte-equal. Only rules present in the index (i.e. installed) are touched.
  for (const file of parsed) {
    const detect = hrReadDetect(file.frontmatter.detect);
    if (detect === undefined) continue;
    for (const rule of file.rules) {
      const indexed = index.byId[rule.id];
      if (indexed) indexed.detect = detect;
    }
  }

  const indexJsonPath = resolve(repoRoot, 'blueprint/harness-rules-index.json');
  ensureDir(indexJsonPath);
  writeFileSync(indexJsonPath, JSON.stringify(index, null, 2) + '\n', 'utf-8');

  const indexMdPath = resolve(repoRoot, 'docs/harness-rules/INDEX.md');
  ensureDir(indexMdPath);
  writeFileSync(
    indexMdPath,
    buildHumanIndex(index, { title: 'Harness Rules — Index', generateCmd: 'hr:generate' }),
    'utf-8',
  );

  console.log(
    `✓ Índice regenerado: ${index.totalRules} reglas (${index.activeRules} activas, ${index.derogatedRules} derogadas, ${index.proposedRules} propuestas) en ${index.totalFiles} archivos.`,
  );
  console.log(`  → ${indexJsonPath}`);
  console.log(`  → ${indexMdPath}`);
}

runCatalogMain(main, 'generate-index');
