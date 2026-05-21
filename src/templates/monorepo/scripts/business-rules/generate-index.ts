/**
 * Generates `cliter/business-rules-index.json` and `docs/business-rules/INDEX.md`
 * by walking the catalog. Fails on duplicate identifiers, malformed frontmatter,
 * or rules without a parseable metadata table.
 *
 * Invoked via `pnpm br:generate`.
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { parseCatalog, findRepoRoot } from './parse-catalog';
import type { CatalogIndex, IndexedRule, ParsedFile } from './types';

function buildIndex(parsed: ParsedFile[]): CatalogIndex {
  const byId: Record<string, IndexedRule> = {};
  const byBoundedContext: Record<string, string[]> = {};
  const byAggregate: Record<string, string[]> = {};
  const byKeyword: Record<string, string[]> = {};
  const byPath: Array<{ pattern: string; ruleIds: string[] }> = [];
  let activeRules = 0;
  let derogatedRules = 0;
  let proposedRules = 0;
  let totalRules = 0;

  const errors: string[] = [];
  for (const file of parsed) {
    const fm = file.frontmatter;
    if (!fm || !Array.isArray(fm.bounded_contexts) || !Array.isArray(fm.aggregates)) {
      errors.push(`Frontmatter inválido en ${file.relativePath}`);
      continue;
    }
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
        bounded_contexts: fm.bounded_contexts,
        aggregates: fm.aggregates,
        paths: fm.paths,
        keywords: fm.keywords,
        state: rule.state,
        severity: rule.severity,
        last_updated: fm.last_updated,
      };
      byId[rule.id] = indexed;
      totalRules++;
      if (rule.state === 'active') activeRules++;
      else if (rule.state === 'derogated') derogatedRules++;
      else if (rule.state === 'proposed') proposedRules++;

      for (const bc of fm.bounded_contexts) {
        (byBoundedContext[bc] ??= []).push(rule.id);
      }
      for (const agg of fm.aggregates) {
        (byAggregate[agg] ??= []).push(rule.id);
      }
      for (const kw of fm.keywords) {
        (byKeyword[kw.toLowerCase()] ??= []).push(rule.id);
      }
      for (const pattern of fm.paths) {
        let entry = byPath.find((p) => p.pattern === pattern);
        if (!entry) {
          entry = { pattern, ruleIds: [] };
          byPath.push(entry);
        }
        entry.ruleIds.push(rule.id);
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Errores al construir el índice:\n  - ${errors.join('\n  - ')}`);
  }

  return {
    generatedAt: new Date().toISOString(),
    totalFiles: parsed.length,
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

function buildHumanIndex(index: CatalogIndex): string {
  const lines: string[] = [];
  lines.push('# Business Rules — Index');
  lines.push('');
  lines.push(
    `> Generado automáticamente. **No editar a mano**. Regenera con \`pnpm br:generate\`.`,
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
  lines.push(
    '| ID | Título | BCs | Agregados | Estado | Severidad | Last updated | Archivo |',
  );
  lines.push(
    '| -- | ------ | --- | --------- | ------ | --------- | ------------ | ------- |',
  );
  const sorted = Object.values(index.byId).sort((a, b) => a.id.localeCompare(b.id));
  for (const r of sorted) {
    const bcs = r.bounded_contexts.join(', ');
    const aggs = r.aggregates.map((a) => a.split('/').pop()).join(', ');
    lines.push(
      `| \`${r.id}\` | ${r.title} | ${bcs} | ${aggs} | \`${r.state}\` | \`${r.severity}\` | ${r.last_updated} | [link](../../${r.filePath}) |`,
    );
  }
  lines.push('');
  return lines.join('\n');
}

function ensureDir(filePath: string): void {
  mkdirSync(dirname(filePath), { recursive: true });
}

async function main(): Promise<void> {
  const repoRoot = findRepoRoot();
  const parsed = await parseCatalog({ repoRoot });
  const index = buildIndex(parsed);

  const indexJsonPath = resolve(repoRoot, 'cliter/business-rules-index.json');
  ensureDir(indexJsonPath);
  writeFileSync(indexJsonPath, JSON.stringify(index, null, 2) + '\n', 'utf-8');

  const indexMdPath = resolve(repoRoot, 'docs/business-rules/INDEX.md');
  ensureDir(indexMdPath);
  writeFileSync(indexMdPath, buildHumanIndex(index), 'utf-8');

  console.log(
    `✓ Índice regenerado: ${index.totalRules} reglas (${index.activeRules} activas, ${index.derogatedRules} derogadas, ${index.proposedRules} propuestas) en ${index.totalFiles} archivos.`,
  );
  console.log(`  → ${indexJsonPath}`);
  console.log(`  → ${indexMdPath}`);
}

main().catch((err) => {
  console.error('✗ generate-index falló:');
  console.error(err.message ?? err);
  process.exit(1);
});
