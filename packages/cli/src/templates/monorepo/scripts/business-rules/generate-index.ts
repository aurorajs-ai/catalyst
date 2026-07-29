/**
 * Generates `cliter/business-rules-index.json` and `docs/business-rules/INDEX.md`
 * by walking the catalog. Fails on duplicate identifiers, malformed frontmatter,
 * or rules without a parseable metadata table.
 *
 * The index-building and human-index logic lives in the shared catalog runtime
 * (`../_catalog-runtime/build-index`): this script shrinks to BR-specific
 * config — the field reader, the (constant) inclusion predicate, and the file
 * writes — plus the shared `runCatalogMain` guard.
 *
 * Invoked via `pnpm br:generate`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

import type { ReadFieldsResult } from '../_catalog-runtime';
import type { FileFrontmatter } from './types';

import {
  buildHumanIndex,
  buildIndex,
  runCatalogMain,
  TOTAL_FILES_MODE,
} from '../_catalog-runtime';
import { findRepoRoot, parseCatalog } from './parse-catalog';

/**
 * Reads the BR index fields from the already-typed `FileFrontmatter`. BR
 * requires `aggregates`; both `bounded_contexts` and `aggregates` must be
 * arrays. On failure the offending field is named so `buildIndex` reports it
 * precisely instead of a blanket "Frontmatter inválido".
 */
function brReadFields(frontmatter: FileFrontmatter): ReadFieldsResult {
  if (!frontmatter || !Array.isArray(frontmatter.bounded_contexts)) {
    return { field: 'bounded_contexts', ok: false };
  }

  if (!Array.isArray(frontmatter.aggregates)) {
    return { field: 'aggregates', ok: false };
  }

  return {
    fields: {
      aggregates: frontmatter.aggregates,
      // Quoted: snake_case is the frontmatter/index JSON contract
      'bounded_contexts': frontmatter.bounded_contexts,
      keywords: frontmatter.keywords,
      'last_updated': frontmatter.last_updated,
      paths: frontmatter.paths,
    },
    ok: true,
  };
}

function ensureDir(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot();
  const parsed = await parseCatalog({ repoRoot });
  const index = buildIndex<FileFrontmatter>({
    // BR has no scope-based portability filter: every parsed file participates.
    isFileInstalled: () => true,
    parsed,
    readFields: brReadFields,
    totalFilesMode: TOTAL_FILES_MODE.ALL_PARSED,
  });

  const indexJsonPath = resolve(repoRoot, 'cliter/business-rules-index.json');
  ensureDir(indexJsonPath);
  writeFileSync(indexJsonPath, JSON.stringify(index, null, 2) + '\n', 'utf8');

  const indexMdPath = resolve(repoRoot, 'docs/business-rules/INDEX.md');
  ensureDir(indexMdPath);
  writeFileSync(
    indexMdPath,
    buildHumanIndex(index, { generateCmd: 'br:generate', title: 'Business Rules — Index' }),
    'utf8',
  );

  console.log(
    `✓ Índice regenerado: ${index.totalRules} reglas (${index.activeRules} activas, ${index.derogatedRules} derogadas, ${index.proposedRules} propuestas) en ${index.totalFiles} archivos.`,
  );
  console.log(`  → ${indexJsonPath}`);
  console.log(`  → ${indexMdPath}`);
}

runCatalogMain(main, 'generate-index');
