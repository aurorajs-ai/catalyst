import { spawnSync } from 'node:child_process';
/**
 * Promote rules declared in an archived OpenSpec change into the catalog.
 *
 * Reads `openspec/changes/archive/<name>/proposal.md`, locates the
 * `## Business rules affected` section, and applies the declared actions:
 *
 *   - `mantiene BR-...`  → no-op (rule is referenced but unchanged)
 *   - `deroga BR-...`    → flip rule state to `derogated`, append a derogation
 *                          note that points back to the archive
 *   - `extiende BR-...`  → leave the rule active, mention the extension in its
 *                          "Reglas relacionadas" section
 *   - new `BR-...-NEW-N` → emit guidance for the user to add the new rule
 *                          (we don't auto-create skeletons because the per-rule
 *                          body is content-rich and benefits from human input)
 *
 * After applying changes, the index is regenerated.
 *
 * Usage:
 *   The script is invoked from the slash command /business-rules:promote
 *   (it is NOT exposed as `pnpm br:*` because the dev's flow always goes
 *   through Claude Code: the script applies the deterministic actions and
 *   Claude continues the session to fill the body of each new rule from
 *   code/tests/proposal in the same session).
 *
 *   Direct invocation (e.g. for tooling or debugging):
 *     npx tsx scripts/business-rules/promote.ts                          # most recent archive
 *     npx tsx scripts/business-rules/promote.ts 2026-05-03-foo           # specific archive
 *     npx tsx scripts/business-rules/promote.ts 2026-05-03-foo --dry-run # preview
 */
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { findRepoRoot } from './parse-catalog';

type RuleAction =
  | {
      aggregate: string;
      boundedContext: string;
      idPrefix?: string;
      kind: 'nueva';
      title: string;
    }
  | { id: string; kind: 'deroga'; reason?: string; title: string; }
  | { id: string; kind: 'extiende'; relatesTo?: string; title: string; }
  | { id: string; kind: 'mantiene'; title: string };

const ACTION_KEYWORDS: Array<{ kind: 'deroga' | 'extiende' | 'mantiene'; pattern: RegExp; }> = [
  { kind: 'deroga', pattern: /\bderog/i },
  { kind: 'extiende', pattern: /\bextiend/i },
  { kind: 'mantiene', pattern: /\bmantien/i },
];

function findLatestArchive(repoRoot: string): null | string {
  const archiveDir = resolve(repoRoot, 'openspec/changes/archive');
  if (!existsSync(archiveDir)) return null;
  const entries = readdirSync(archiveDir)
    .filter((name) => statSync(resolve(archiveDir, name)).isDirectory())
    .sort();
  return entries.length > 0 ? entries.at(-1) : null;
}

function extractAffectedSection(proposalContent: string): null | string {
  // (?![\s\S]) = end-of-string. The previous `\Z` is a PCRE anchor that JS
  // does not support: it matched a literal "Z", truncating the section at the
  // first "Z" character instead of at the end of input.
  const match = proposalContent.match(
    /^##\s+Business rules affected[\s\S]*?(?=^##\s|(?![\s\S]))/m,
  );
  return match ? match[0] : null;
}

function parseRuleActions(section: string): RuleAction[] {
  const actions: RuleAction[] = [];
  const lines = section.split('\n');
  for (const raw of lines) {
    const line = raw.trim();
    if (!line.startsWith('-') && !line.startsWith('*')) continue;

    // NEW rule format. Two accepted shapes (the path is mandatory):
    //   - en `<bc>/<aggregate>` — <title>
    //   - BR-<PREFIX> en `<bc>/<aggregate>` — <title>
    const newPathMatch = line.match(
      /(?:\b(BR-[A-Z0-9-]+)\s+)?en\s+`([a-z][a-z0-9-]*)\/([a-z][a-z0-9-]*)`/,
    );
    if (newPathMatch) {
      const idPrefix = newPathMatch[1];
      const boundedContext = newPathMatch[2];
      const aggregate = newPathMatch[3];
      const titleMatch = line.match(/—\s*(.+)$/);
      const title = titleMatch ? titleMatch[1].trim() : '';
      actions.push({
        aggregate,
        boundedContext,
        idPrefix,
        kind: 'nueva',
        title,
      });
      continue;
    }

    const idMatch = line.match(/\b(BR-[A-Z0-9-]+)\b/);
    if (!idMatch) continue;
    const id = idMatch[1];
    const titleMatch = line.match(/—\s*(.+)$/) || line.match(/-\s*(.+)$/);
    const title = titleMatch ? titleMatch[1].trim() : id;

    let kind: 'deroga' | 'extiende' | 'mantiene' = 'mantiene';
    for (const k of ACTION_KEYWORDS) {
      if (k.pattern.test(line)) {
        kind = k.kind;
        break;
      }
    }

    actions.push({ id, kind, title });
  }

  return actions;
}

interface CatalogIndex {
  byId: Record<
    string,
    {
      aggregates: string[];
      filePath: string;
      id: string;
      state: string;
      title: string;
    }
  >;
}

function loadIndex(repoRoot: string): CatalogIndex | null {
  const path = resolve(repoRoot, 'cliter/business-rules-index.json');
  if (!existsSync(path)) return null;
  return JSON.parse(readFileSync(path, 'utf8')) as CatalogIndex;
}

function applyDerogation(
  filePath: string,
  ruleId: string,
  archiveName: string,
  today: string,
): boolean {
  let content = readFileSync(filePath, 'utf8');
  const ruleHeadingRe = new RegExp(
    `^##\\s+${escapeRegex(ruleId)}\\s+—[^\\n]*$`,
    'm',
  );
  const match = content.match(ruleHeadingRe);
  if (!match || match.index === undefined) return false;
  const startIdx = match.index;
  const headingEnd = startIdx + match[0].length;
  const restAfterHeading = content.slice(headingEnd);
  const nextHeadingMatch = restAfterHeading.match(/^##\s/m);
  const sectionEnd =
    nextHeadingMatch && nextHeadingMatch.index !== undefined
      ? headingEnd + nextHeadingMatch.index
      : content.length;

  let section = content.slice(startIdx, sectionEnd);

  const stateLineRe = /^(\|\s*Estado\s*\|\s*)`active`/m;
  const proposedLineRe = /^(\|\s*Estado\s*\|\s*)`proposed`/m;
  if (stateLineRe.test(section)) {
    section = section.replace(stateLineRe, '$1`derogated`');
  } else if (proposedLineRe.test(section)) {
    section = section.replace(proposedLineRe, '$1`derogated`');
  } else {
    return false;
  }

  if (!/###\s+Derogación/i.test(section)) {
    const note = `\n### Derogación\n\nDerogada el ${today} a partir del cambio archivado \`openspec/changes/archive/${archiveName}/\`. La regla se conserva como entrada histórica; su identificador no se reutiliza.\n`;
    section = section.trimEnd() + '\n' + note;
  }

  content = content.slice(0, startIdx) + section + content.slice(sectionEnd);
  writeFileSync(filePath, content, 'utf8');
  return true;
}

function escapeRegex(s: string): string {
  return s.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
}

function extractIdsFromFile(filePath: string): string[] {
  const content = readFileSync(filePath, 'utf8');
  const matches = content.matchAll(/^##\s+(BR-[A-Z0-9-]+)\s+—/gm);
  return [...matches].map((m) => m[1]);
}

function inferIdPrefixFromFile(filePath: string): null | string {
  const ids = extractIdsFromFile(filePath);
  if (ids.length === 0) return null;
  const counts: Record<string, number> = {};
  for (const id of ids) {
    const parts = id.split('-');
    if (parts.length < 4) continue;
    const prefix = parts.slice(0, - 1).join('-');
    counts[prefix] = (counts[prefix] ?? 0) + 1;
  }

  let best: null | string = null;
  let bestCount = 0;
  for (const [prefix, count] of Object.entries(counts)) {
    if (count > bestCount) {
      best = prefix;
      bestCount = count;
    }
  }

  return best;
}

function nextSequentialId(
  prefix: string,
  reservedIds: Set<string>,
  index: CatalogIndex,
): string {
  const candidates = new Set<string>(reservedIds);
  for (const id of Object.keys(index.byId)) candidates.add(id);
  let max = 0;
  for (const id of candidates) {
    if (!id.startsWith(`${prefix}-`)) continue;
    const tail = id.slice(prefix.length + 1);
    const n = Number.parseInt(tail, 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }

  const next = (max + 1).toString().padStart(3, '0');
  return `${prefix}-${next}`;
}

function applyNewRuleScaffold(
  repoRoot: string,
  action: Extract<RuleAction, { kind: 'nueva' }>,
  index: CatalogIndex,
  reservedIds: Set<string>,
  archiveName: string,
): { filePath: string; ok: true; ruleId: string; } | { ok: false; reason: string } {
  const aggregateQualified = `${action.boundedContext}/${action.aggregate}`;
  const filePath = resolve(
    repoRoot,
    'cliter',
    action.boundedContext,
    'business-rules',
    `${action.aggregate}.md`,
  );

  if (!existsSync(filePath)) {
    return {
      ok: false,
      reason: `el archivo ${filePath} no existe; crea primero el .md del agregado (con frontmatter mínimo) o ejecuta /business-rules:document para crear el scaffold`,
    };
  }

  const prefix = action.idPrefix ?? inferIdPrefixFromFile(filePath);
  if (!prefix) {
    return {
      ok: false,
      reason: `no se pudo inferir el prefijo de ID porque no hay reglas previas en ${aggregateQualified}; declara el prefijo explícitamente en el proposal: \`- BR-<PREFIX> en \\\`${aggregateQualified}\\\` — ${action.title}\``,
    };
  }

  const ruleId = nextSequentialId(prefix, reservedIds, index);
  reservedIds.add(ruleId);

  const scaffold = [
    '',
    '---',
    '',
    `## ${ruleId} — ${action.title}`,
    '',
    '| Campo     | Valor                                                                  |',
    '| --------- | ---------------------------------------------------------------------- |',
    '| Estado    | `proposed`                                                             |',
    '| Severidad | `blocking` <!-- [VERIFICAR] ajustar a `informational` si aplica -->    |',
    `| Origen    | \`openspec/changes/archive/${archiveName}/proposal.md\`                |`,
    '',
    '### Enunciado',
    '',
    '<!-- [VERIFICAR] Redacta una o dos frases en español describiendo la regla. -->',
    '',
    '### Casos exhaustivos',
    '',
    '<!-- [VERIFICAR] Define las columnas y enumera los casos relevantes. -->',
    '',
    '| #   | <columna 1> | Resultado |',
    '| --- | ----------- | --------- |',
    '| 1   | ...         | ...       |',
    '',
    '### Implementa',
    '',
    '<!-- [VERIFICAR] Cita paths reales del código que implementan esta regla. -->',
    '',
    '- `backend/src/@app/<bc>/<agg>/.../<file>.ts:<line>` — <qué hace en el flujo>',
    '',
    '### Tests',
    '',
    '<!-- [VERIFICAR] Cita los tests linkeables. -->',
    '',
    '',
  ].join('\n');

  const content = readFileSync(filePath, 'utf8');
  const trimmed = content.trimEnd();
  writeFileSync(filePath, trimmed + '\n' + scaffold, 'utf8');

  return { filePath, ok: true, ruleId };
}

function regenerateIndex(repoRoot: string): { ok: boolean; output: string } {
  const result = spawnSync('pnpm', ['--silent', 'br:generate'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  return {
    ok: result.status === 0,
    output: (result.stdout ?? '') + (result.stderr ?? ''),
  };
}

interface PromoteSummary {
  applied: { id: string; kind: string; note?: string }[];
  archive: string;
  newRulesCreated: { filePath: string; ruleId: string; title: string; }[];
  newRulesPending: { line: string; reason: string; }[];
  skipped: { id: string; reason: string }[];
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const archiveArg = args.find((a) => !a.startsWith('--'));
  const repoRoot = findRepoRoot();

  const archiveName = archiveArg ?? findLatestArchive(repoRoot);
  if (!archiveName) {
    console.error('✗ No se encontró ningún archive en `openspec/changes/archive/`.');
    process.exit(1);
  }

  const proposalPath = resolve(
    repoRoot,
    'openspec/changes/archive',
    archiveName,
    'proposal.md',
  );
  if (!existsSync(proposalPath)) {
    console.error(`✗ No existe ${proposalPath}.`);
    process.exit(1);
  }

  console.log(`› Promoting rules from archive: ${archiveName}`);
  if (dryRun) console.log('  (dry run — no se escribirán cambios)');

  const proposalContent = readFileSync(proposalPath, 'utf8');
  const section = extractAffectedSection(proposalContent);
  if (!section) {
    console.log('  Sin sección "## Business rules affected" en el proposal. Nada que hacer.');
    return;
  }

  const actions = parseRuleActions(section);
  if (actions.length === 0) {
    console.log('  Sección encontrada pero sin acciones declaradas. Nada que hacer.');
    return;
  }

  const summary: PromoteSummary = {
    applied: [],
    archive: archiveName,
    newRulesCreated: [],
    newRulesPending: [],
    skipped: [],
  };

  const index = loadIndex(repoRoot);
  if (!index) {
    console.error(
      '✗ El índice del catálogo no existe. Ejecuta `pnpm br:generate` antes de promote.',
    );
    process.exit(1);
  }

  const today = new Date().toISOString().slice(0, 10);
  const reservedIds = new Set<string>();

  for (const action of actions) {
    if (action.kind === 'nueva') {
      if (dryRun) {
        summary.newRulesPending.push({
          line: `${action.boundedContext}/${action.aggregate} — ${action.title}`,
          reason: '(dry run) crearía scaffold',
        });
        continue;
      }

      const result = applyNewRuleScaffold(
        repoRoot,
        action,
        index,
        reservedIds,
        archiveName,
      );
      if (result.ok) {
        summary.newRulesCreated.push({
          filePath: result.filePath,
          ruleId: result.ruleId,
          title: action.title,
        });
      } else {
        summary.newRulesPending.push({
          line: `${action.boundedContext}/${action.aggregate} — ${action.title}`,
          reason: result.reason,
        });
      }

      continue;
    }

    const indexEntry = index.byId[action.id];
    if (!indexEntry) {
      summary.skipped.push({
        id: action.id,
        reason: `no encontrada en el catálogo`,
      });
      continue;
    }

    const filePath = resolve(repoRoot, indexEntry.filePath);

    if (action.kind === 'mantiene' || action.kind === 'extiende') {
      summary.applied.push({
        id: action.id,
        kind: action.kind,
        note:
          action.kind === 'extiende'
            ? 'sin cambios automáticos; revisar "Reglas relacionadas" manualmente'
            : 'sin cambios',
      });
      continue;
    }

    if (action.kind === 'deroga') {
      if (dryRun) {
        summary.applied.push({
          id: action.id,
          kind: 'deroga',
          note: `(dry run) marcaría como derogated en ${indexEntry.filePath}`,
        });
        continue;
      }

      const ok = applyDerogation(filePath, action.id, archiveName, today);
      if (ok) {
        summary.applied.push({
          id: action.id,
          kind: 'deroga',
          note: `marcada derogated en ${indexEntry.filePath}`,
        });
      } else {
        summary.skipped.push({
          id: action.id,
          reason: 'no se pudo localizar/modificar la fila Estado',
        });
      }
    }
  }

  if (
    !dryRun &&
    (summary.applied.some((a) => a.kind === 'deroga') ||
      summary.newRulesCreated.length > 0)
  ) {
    const regen = regenerateIndex(repoRoot);
    if (!regen.ok) {
      console.error('\n✗ La regeneración del índice falló:');
      console.error(regen.output);
      process.exit(1);
    }
  }

  console.log('\n=== Resumen ===');
  console.log(`Archive: ${summary.archive}`);
  console.log(`Acciones aplicadas: ${summary.applied.length}`);
  for (const a of summary.applied) {
    console.log(`  ✓ ${a.kind} ${a.id}${a.note ? ` — ${a.note}` : ''}`);
  }

  if (summary.skipped.length > 0) {
    console.log(`\nAcciones saltadas: ${summary.skipped.length}`);
    for (const s of summary.skipped) {
      console.log(`  - ${s.id}: ${s.reason}`);
    }
  }

  if (summary.newRulesCreated.length > 0) {
    console.log(
      `\nReglas nuevas creadas (state=proposed): ${summary.newRulesCreated.length}`,
    );
    console.log(
      '  Tienen scaffold completo con secciones marcadas [VERIFICAR]. Rellena',
    );
    console.log(
      '  el body (Enunciado, Casos exhaustivos, Implementa, Tests) y cuando',
    );
    console.log(
      '  esté listo cambia el Estado a `active`. Regenera con `pnpm br:generate`.',
    );
    for (const n of summary.newRulesCreated) {
      console.log(`  ✓ ${n.ruleId} — ${n.title}`);
      console.log(`    en ${n.filePath}`);
    }
  }

  if (summary.newRulesPending.length > 0) {
    console.log(
      `\nReglas nuevas no creadas: ${summary.newRulesPending.length}`,
    );
    for (const n of summary.newRulesPending) {
      console.log(`  - ${n.line}`);
      console.log(`    ${n.reason}`);
    }
  }
}

try {
  await main();
} catch (error) {
  console.error('✗ promote falló:');
  console.error(error.message ?? error);
  process.exit(1);
}
