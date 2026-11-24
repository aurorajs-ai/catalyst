/**
 * Structural audit of the harness-rules catalog.
 *
 * Sections produced by this script:
 *   A) Health — counts (active/derogated/proposed/total rules, total files),
 *               topics covered, estimated catalog size in tokens + size bucket.
 *   B) Drift  — mechanical checks (read-only) over the catalog and the code it
 *               governs:
 *                 (1a) `paths` globs matching ZERO files on disk — dead
 *                      governance: the rule governs nothing → the audit fails
 *                      (exit 2).
 *                 (1b) `### Anchor patterns` globs matching ZERO files —
 *                      reported informationally: an anchor watches for a
 *                      violation that may not exist yet (expected/healthy), so a
 *                      zero match does NOT fail the audit. A genuinely dead or
 *                      typo'd anchor is still surfaced here and judged in E.
 *                 (2) an active `detect.pattern` matching no governed file
 *                     (dead teeth); a very high match count is flagged as
 *                     "possibly too broad" (judgment deferred to section E).
 *                 (3) a `bc-bound` rule whose `blueprint/<bc>/` directory is absent
 *                     (uninstalled BC).
 *                 (4) `scope` ↔ `bounded_contexts` incoherence (project → [],
 *                     bc-bound → exactly 1, multi-bc → ≥2).
 *                 (5) orphan `@rule HR-…` citations in code + zombie rules
 *                     (active, >30 days, uncited). Empty today (0 HR citations).
 *                 (6) stale `[VERIFICAR]` / `[ASUNCIÓN]` markers in rule bodies
 *                     whose file `last_updated` is older than 30 days.
 *
 * Section E (semantic tensions over the rule bodies) is NOT produced here.
 * It is added by Claude continuing the session when the audit is invoked via
 * the slash command /harness-rules:audit (structural script + LLM continuation
 * pattern, same as /business-rules:audit). The script is deterministic and
 * read-only; the semantic pass requires reasoning and is the LLM's job.
 *
 * Usage:
 *   The script is invoked from the slash command /harness-rules:audit (it is NOT
 *   exposed as `pnpm hr:*`, matching the BR audit convention: the useful output
 *   is the integrated one with section E, which only the slash command produces).
 *
 *   Direct invocation (e.g. for tooling, debugging, future CI):
 *     npx tsx scripts/harness-rules/audit.ts            # human-readable
 *     npx tsx scripts/harness-rules/audit.ts --json     # JSON for tooling
 *
 * Exit codes:
 *   0 — clean
 *   2 — warnings present (drift / stale markers / size bucket over OK)
 *   1 — the script itself failed (missing index, unexpected error)
 *
 * Read-only contract: this script only reads (parseCatalog + grep + existsSync)
 * and writes to stdout/stderr. It NEVER mutates the catalog or the index.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import fastGlob from 'fast-glob';
import {
  parseCatalog,
  findRepoRoot,
  loadCatalogIndex,
  extractSection,
  hasGlobMetachars,
} from '../_catalog-runtime';
import type { CatalogIndex, ParsedFile } from '../_catalog-runtime';
import { HARNESS_SCOPE } from './types';
import type { HrFrontmatter, HarnessScope } from './types';

const STALE_AGE_DAYS = 30;
const SIZE_INFO = 150;
const SIZE_WARN = 250;
const SIZE_SOFT_ERROR = 500;
const SIZE_REARCHITECT = 1000;
const TOKENS_PER_RULE_AVG = 700;

/**
 * Above this many matches a `detect.pattern` is flagged as "possibly too broad".
 * The structural script does NOT judge it — it surfaces the count and defers the
 * verdict to section E (the LLM continuation reads the bodies to decide).
 */
const DETECT_BROAD_THRESHOLD = 50;

const SIZE_BUCKET = {
  OK: 'OK',
  INFO: 'INFO',
  WARN: 'WARN',
  SOFT_ERROR: 'SOFT_ERROR',
  REARCHITECT: 'REARCHITECT',
} as const;

type SizeBucket = (typeof SIZE_BUCKET)[keyof typeof SIZE_BUCKET];

interface DeadGlob {
  ruleId: string;
  glob: string;
  source: string;
}

interface DeadDetect {
  ruleId: string;
  pattern: string;
}

interface BroadDetect {
  ruleId: string;
  pattern: string;
  matchCount: number;
}

interface UninstalledBc {
  ruleId: string;
  boundedContext: string;
  expectedDir: string;
}

interface ScopeIncoherence {
  ruleId: string;
  scope: HarnessScope;
  boundedContextCount: number;
  expected: string;
}

interface OrphanCitation {
  ruleId: string;
  filePath: string;
  line: number;
}

interface ZombieRule {
  ruleId: string;
  ageDays: number;
}

interface StaleAssumption {
  ruleId: string;
  marker: string;
  ageDays: number;
  file: string;
}

interface AuditHealth {
  totalFiles: number;
  activeRules: number;
  derogatedRules: number;
  proposedRules: number;
  totalRules: number;
  topicsCovered: string[];
  estimatedTokens: number;
  sizeBucket: SizeBucket;
}

interface AuditDrift {
  deadPathGlobs: DeadGlob[];
  emptyAnchorGlobs: DeadGlob[];
  deadDetects: DeadDetect[];
  broadDetects: BroadDetect[];
  uninstalledBcs: UninstalledBc[];
  scopeIncoherences: ScopeIncoherence[];
  orphanCitations: OrphanCitation[];
  zombieRules: ZombieRule[];
  staleAssumptions: StaleAssumption[];
}

interface AuditReport {
  generatedAt: string;
  health: AuditHealth;
  drift: AuditDrift;
}

const HR_GLOBS = ['blueprint/harness-rules/*.md', 'blueprint/*/harness-rules/*.md'];
const HR_INDEX_FILE = 'blueprint/harness-rules-index.json';
const ASSUMPTION_MARKER = /\[(VERIFICAR|ASUNCIÓN)[^\]]*\]/g;

/** A glob is a `paths`-style anchor: a backticked token at a known top-level repo dir. */
const ANCHOR_GLOB = /`((?:backend|frontend|blueprint|scripts|docs)\/[^`\s]+)`/g;

/**
 * Prose-placeholder markers that disqualify a backticked token from being a real
 * path glob: angle-bracket placeholders (`<bc>`, `<other-bc>`), parenthesized
 * alternation written as illustration (`@(api|app|…)`), a pipe, or a trailing
 * ellipsis (`…/...`). `*`, `?`, `{`, `}` are valid glob syntax and are kept.
 */
const PROSE_PLACEHOLDER = /[<>()|]|\.\.\./;

function daysSince(iso: string): number {
  const timestamp = new Date(iso).getTime();
  return Math.floor((Date.now() - timestamp) / 86400000);
}

function classifySize(activeRules: number): SizeBucket {
  if (activeRules >= SIZE_REARCHITECT) return SIZE_BUCKET.REARCHITECT;
  if (activeRules >= SIZE_SOFT_ERROR) return SIZE_BUCKET.SOFT_ERROR;
  if (activeRules >= SIZE_WARN) return SIZE_BUCKET.WARN;
  if (activeRules >= SIZE_INFO) return SIZE_BUCKET.INFO;
  return SIZE_BUCKET.OK;
}

/** Topic = filename stem (e.g. `blueprint/harness-rules/types-acl.md` → `types-acl`). */
function topicFromPath(relativePath: string): string {
  const segments = relativePath.split('/');
  const fileName = segments[segments.length - 1];
  return fileName.replace(/\.md$/, '');
}

/**
 * Counts files on disk matching a single glob. The search is naturally SCOPED to
 * the rule's declared area because the catalog globs are anchored to a known
 * top-level repo dir (`backend/…`, `frontend/…`, etc.): fast-glob only walks
 * under that prefix, never the whole repo. A non-glob concrete path is
 * existence-checked directly instead of globbed.
 */
async function countMatches(repoRoot: string, glob: string): Promise<number> {
  if (!hasGlobMetachars(glob)) {
    return existsSync(resolve(repoRoot, glob)) ? 1 : 0;
  }
  const matches = await fastGlob(glob, {
    cwd: repoRoot,
    absolute: false,
    dot: false,
    onlyFiles: true,
    ignore: ['**/node_modules/**', '**/dist/**', '**/.angular/**'],
  });
  return matches.length;
}

/**
 * Extracts the real path-glob tokens from a rule's `### Anchor patterns` section.
 * Returns only backticked tokens anchored to a known top-level repo dir whose
 * syntax is an actual glob/path — NOT prose illustrations. Two classes of token
 * are skipped:
 *   - heuristics that are not paths (e.g. "Interfaces locales con prefijo `Raw`"),
 *     filtered out by the top-level-dir anchor;
 *   - path-shaped prose with placeholders (`backend/src/@app/<bc>/**`,
 *     `backend/src/@(api|app|aurora|bridges)/...`), filtered by PROSE_PLACEHOLDER.
 * The result is de-duplicated so a glob repeated across anchor lines is checked
 * once.
 */
function extractAnchorGlobs(body: string): string[] {
  const section = extractSection(body, '### Anchor patterns');
  if (section === null) return [];
  const out = new Set<string>();
  for (const match of section.matchAll(ANCHOR_GLOB)) {
    const token = match[1];
    if (PROSE_PLACEHOLDER.test(token)) continue;
    out.add(token);
  }
  return Array.from(out);
}

/**
 * Greps the files under a rule's governed `paths` for a literal substring
 * pattern. Returns the number of governed files that contain it. The search is
 * scoped to the rule's `paths` globs, not the whole repo.
 */
async function countDetectMatches(
  repoRoot: string,
  paths: readonly string[],
  pattern: string,
): Promise<number> {
  const globs = paths.filter((path) => hasGlobMetachars(path));
  const searchGlobs = globs.length > 0 ? globs : paths.slice();
  if (searchGlobs.length === 0) return 0;
  const files = await fastGlob(searchGlobs, {
    cwd: repoRoot,
    absolute: true,
    onlyFiles: true,
    ignore: ['**/node_modules/**', '**/dist/**', '**/.angular/**'],
  });
  let matchingFiles = 0;
  for (const filePath of files) {
    let content: string;
    try {
      content = readFileSync(filePath, 'utf-8');
    } catch {
      continue;
    }
    if (content.includes(pattern)) matchingFiles++;
  }
  return matchingFiles;
}

/**
 * Finds every `@rule HR-…` citation in the application source. Used to detect
 * orphan citations (id not in the index) and zombie rules (uncited actives).
 * Empty today — HR citations are not yet introduced in code — but future-proof.
 */
async function findHrCitations(repoRoot: string): Promise<OrphanCitation[]> {
  const patterns = ['backend/src/**/*.{ts,tsx}', 'frontend/src/**/*.{ts,tsx,html}'];
  const files = await fastGlob(patterns, {
    cwd: repoRoot,
    absolute: true,
    onlyFiles: true,
    ignore: ['**/node_modules/**', '**/dist/**', '**/.angular/**'],
  });
  const citationPattern = /@rule\s+(HR-[A-Z0-9-]+)/g;
  const out: OrphanCitation[] = [];
  for (const filePath of files) {
    let content: string;
    try {
      content = readFileSync(filePath, 'utf-8');
    } catch {
      continue;
    }
    if (!content.includes('@rule')) continue;
    const lines = content.split('\n');
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      for (const match of lines[lineIndex].matchAll(citationPattern)) {
        out.push({ ruleId: match[1], filePath, line: lineIndex + 1 });
      }
    }
  }
  return out;
}

function scopeExpectation(scope: HarnessScope): { ok: (count: number) => boolean; text: string } {
  if (scope === HARNESS_SCOPE.PROJECT) {
    return { ok: (count) => count === 0, text: 'bounded_contexts vacío' };
  }
  if (scope === HARNESS_SCOPE.BC_BOUND) {
    return { ok: (count) => count === 1, text: 'exactamente 1 bounded_context' };
  }
  // multi-bc
  return { ok: (count) => count >= 2, text: '≥2 bounded_contexts' };
}

async function buildDrift(
  repoRoot: string,
  index: CatalogIndex,
  parsed: ReadonlyArray<ParsedFile<HrFrontmatter>>,
): Promise<AuditDrift> {
  const deadPathGlobs: DeadGlob[] = [];
  const emptyAnchorGlobs: DeadGlob[] = [];
  const deadDetects: DeadDetect[] = [];
  const broadDetects: BroadDetect[] = [];
  const uninstalledBcs: UninstalledBc[] = [];
  const scopeIncoherences: ScopeIncoherence[] = [];
  const staleAssumptions: StaleAssumption[] = [];

  for (const file of parsed) {
    const frontmatter = file.frontmatter;
    const scope = frontmatter.scope;
    const boundedContexts = Array.isArray(frontmatter.bounded_contexts)
      ? frontmatter.bounded_contexts
      : [];
    const paths = Array.isArray(frontmatter.paths) ? frontmatter.paths : [];
    const fileAgeDays = daysSince(frontmatter.last_updated);

    for (const rule of file.rules) {
      // Check (1a): frontmatter `paths` globs matching zero files. `paths`
      // declares what the rule GOVERNS NOW, so a zero match is real drift —
      // the rule governs nothing → it fails the audit (exit 2).
      for (const path of paths) {
        const matchCount = await countMatches(repoRoot, path);
        if (matchCount === 0) {
          deadPathGlobs.push({ ruleId: rule.id, glob: path, source: 'paths' });
        }
      }
      // Check (1b): `### Anchor patterns` globs matching zero files. An anchor
      // describes what a guard/AI should WATCH FOR; a zero match usually means
      // the watched-for violation does not exist yet (expected, healthy), so it
      // is reported informationally and does NOT fail the audit. A genuinely
      // dead/typo'd anchor is still surfaced here and judged in section E.
      for (const anchorGlob of extractAnchorGlobs(rule.body)) {
        const matchCount = await countMatches(repoRoot, anchorGlob);
        if (matchCount === 0) {
          emptyAnchorGlobs.push({ ruleId: rule.id, glob: anchorGlob, source: 'anchor' });
        }
      }

      // Check (2): active rule with a detect.pattern → grep governed paths.
      const indexed = index.byId[rule.id];
      const isActive = (indexed?.state ?? rule.state) === 'active';
      const detect = frontmatter.detect;
      if (isActive && detect !== undefined && detect !== null && typeof detect.pattern === 'string') {
        const matchCount = await countDetectMatches(repoRoot, paths, detect.pattern);
        if (matchCount === 0) {
          deadDetects.push({ ruleId: rule.id, pattern: detect.pattern });
        } else if (matchCount > DETECT_BROAD_THRESHOLD) {
          broadDetects.push({ ruleId: rule.id, pattern: detect.pattern, matchCount });
        }
      }

      // Check (3): bc-bound rule whose blueprint/<bc>/ directory is absent.
      if (scope === HARNESS_SCOPE.BC_BOUND && boundedContexts.length === 1) {
        const bc = boundedContexts[0];
        if (!existsSync(resolve(repoRoot, 'blueprint', bc))) {
          uninstalledBcs.push({
            ruleId: rule.id,
            boundedContext: bc,
            expectedDir: `blueprint/${bc}/`,
          });
        }
      }

      // Check (4): scope ↔ bounded_contexts coherence.
      const expectation = scopeExpectation(scope);
      if (!expectation.ok(boundedContexts.length)) {
        scopeIncoherences.push({
          ruleId: rule.id,
          scope,
          boundedContextCount: boundedContexts.length,
          expected: expectation.text,
        });
      }

      // Check (6): stale [VERIFICAR] / [ASUNCIÓN] markers in old files.
      if (fileAgeDays >= STALE_AGE_DAYS) {
        for (const match of rule.body.matchAll(ASSUMPTION_MARKER)) {
          staleAssumptions.push({
            ruleId: rule.id,
            marker: match[0],
            ageDays: fileAgeDays,
            file: file.relativePath,
          });
        }
      }
    }
  }

  // Check (5): orphan citations + zombie rules.
  const citations = await findHrCitations(repoRoot);
  const cited = new Set(citations.map((citation) => citation.ruleId));
  const orphanCitations = citations.filter((citation) => index.byId[citation.ruleId] === undefined);

  const zombieRules: ZombieRule[] = [];
  for (const rule of Object.values(index.byId)) {
    if (rule.state !== 'active') continue;
    if (cited.has(rule.id)) continue;
    const ageDays = daysSince(rule.last_updated);
    if (ageDays >= STALE_AGE_DAYS) {
      zombieRules.push({ ruleId: rule.id, ageDays });
    }
  }

  return {
    deadPathGlobs,
    emptyAnchorGlobs,
    deadDetects,
    broadDetects,
    uninstalledBcs,
    scopeIncoherences,
    orphanCitations,
    zombieRules,
    staleAssumptions,
  };
}

function buildHealth(index: CatalogIndex, topicsCovered: string[]): AuditHealth {
  return {
    totalFiles: index.totalFiles,
    activeRules: index.activeRules,
    derogatedRules: index.derogatedRules,
    proposedRules: index.proposedRules,
    totalRules: index.totalRules,
    topicsCovered,
    estimatedTokens: index.totalRules * TOKENS_PER_RULE_AVG,
    sizeBucket: classifySize(index.activeRules),
  };
}

function hasWarnings(report: AuditReport): boolean {
  const drift = report.drift;
  return (
    drift.deadPathGlobs.length > 0 ||
    drift.deadDetects.length > 0 ||
    drift.broadDetects.length > 0 ||
    drift.uninstalledBcs.length > 0 ||
    drift.scopeIncoherences.length > 0 ||
    drift.orphanCitations.length > 0 ||
    drift.zombieRules.length > 0 ||
    drift.staleAssumptions.length > 0 ||
    report.health.sizeBucket !== SIZE_BUCKET.OK
  );
}

function printHumanReport(report: AuditReport): void {
  const health = report.health;
  console.log('=== Harness rules — audit ===');
  console.log(`Generado: ${report.generatedAt}\n`);

  console.log('A) SALUD');
  console.log(`  Reglas activas:    ${health.activeRules}`);
  console.log(`  Reglas derogadas:  ${health.derogatedRules}`);
  console.log(`  Reglas propuestas: ${health.proposedRules}`);
  console.log(`  Total:             ${health.totalRules} en ${health.totalFiles} archivos`);
  console.log(`  Topics cubiertos:  ${health.topicsCovered.join(', ') || '(ninguno)'}`);
  console.log(`  Tamaño estimado:   ~${health.estimatedTokens.toLocaleString()} tokens`);
  console.log(`  Bucket de tamaño:  ${health.sizeBucket}`);
  if (health.sizeBucket !== SIZE_BUCKET.OK) {
    console.log(
      `  ⚠ Considera filtrado por scope/BC en propose y revisión de la arquitectura del catálogo.`,
    );
  }

  const drift = report.drift;
  console.log('\nB) DRIFT');

  if (drift.deadPathGlobs.length === 0) {
    console.log('  ✓ Sin globs `paths` muertos (todas las reglas gobiernan ficheros reales).');
  } else {
    console.log(`  ⚠ Globs de paths sin matches — gobierno muerto (${drift.deadPathGlobs.length}):`);
    for (const item of drift.deadPathGlobs) {
      console.log(`    - [${item.ruleId}] ${item.glob}`);
    }
  }

  if (drift.emptyAnchorGlobs.length > 0) {
    console.log(
      `  ℹ Anchor patterns con 0 matches hoy (${drift.emptyAnchorGlobs.length}) — esperado si vigilan un caso aún inexistente; revisa en sección E si alguno parece pattern muerto o con typo:`,
    );
    for (const item of drift.emptyAnchorGlobs) {
      console.log(`    - [${item.ruleId}] ${item.glob}`);
    }
  }

  if (drift.deadDetects.length === 0) {
    console.log('  ✓ Sin `detect.pattern` muertos (todos matchean código gobernado o no aplican).');
  } else {
    console.log(`  ⚠ detect.pattern sin matches en código gobernado — dientes muertos (${drift.deadDetects.length}):`);
    for (const item of drift.deadDetects) {
      console.log(`    - [${item.ruleId}] "${item.pattern}"`);
    }
  }

  if (drift.broadDetects.length > 0) {
    console.log(`  ⚠ detect.pattern con muchos matches — posiblemente demasiado amplio (${drift.broadDetects.length}); juicio diferido a sección E:`);
    for (const item of drift.broadDetects) {
      console.log(`    - [${item.ruleId}] "${item.pattern}" → ${item.matchCount} ficheros`);
    }
  }

  if (drift.uninstalledBcs.length === 0) {
    console.log('  ✓ Sin reglas bc-bound con BC desinstalado.');
  } else {
    console.log(`  ⚠ Reglas bc-bound con BC desinstalado (${drift.uninstalledBcs.length}):`);
    for (const item of drift.uninstalledBcs) {
      console.log(`    - [${item.ruleId}] BC "${item.boundedContext}" (${item.expectedDir} no existe)`);
    }
  }

  if (drift.scopeIncoherences.length === 0) {
    console.log('  ✓ Coherencia scope ↔ bounded_contexts correcta.');
  } else {
    console.log(`  ⚠ Incoherencias scope ↔ bounded_contexts (${drift.scopeIncoherences.length}):`);
    for (const item of drift.scopeIncoherences) {
      console.log(
        `    - [${item.ruleId}] scope "${item.scope}" exige ${item.expected}, tiene ${item.boundedContextCount}`,
      );
    }
  }

  if (drift.orphanCitations.length === 0) {
    console.log('  ✓ Sin citaciones `@rule HR-…` huérfanas.');
  } else {
    console.log(`  ⚠ Citaciones huérfanas (${drift.orphanCitations.length}):`);
    for (const item of drift.orphanCitations) {
      console.log(`    - ${item.ruleId} en ${item.filePath}:${item.line}`);
    }
  }

  if (drift.zombieRules.length === 0) {
    console.log('  ✓ Sin reglas zombi.');
  } else {
    console.log(`  ⚠ Reglas zombi (${drift.zombieRules.length}):`);
    for (const item of drift.zombieRules) {
      console.log(`    - ${item.ruleId} (${item.ageDays} días sin citas)`);
    }
  }

  if (drift.staleAssumptions.length === 0) {
    console.log('  ✓ Sin marcadores `[VERIFICAR]` / `[ASUNCIÓN]` antiguos.');
  } else {
    console.log(`  ⚠ Marcadores con > ${STALE_AGE_DAYS} días (${drift.staleAssumptions.length}):`);
    for (const item of drift.staleAssumptions) {
      console.log(`    - [${item.ruleId}] ${item.marker} (${item.ageDays} días) en ${item.file}`);
    }
  }

  console.log('\nNota: este script ha cubierto la parte estructural del audit (secciones A-B).');
  console.log('      Para incluir el análisis semántico (sección E — tensiones latentes entre');
  console.log('      reglas: anchor patterns contradictorios sobre paths solapados, matrices de');
  console.log('      decisión contradictorias, detect demasiado amplio/estrecho), invoca el slash');
  console.log('      command /harness-rules:audit en Claude Code: corre este script y luego Claude');
  console.log('      continúa la sesión con el análisis semántico. La sección E NO la produce este');
  console.log('      script, sino la continuación del LLM.');
  console.log('');
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const repoRoot = findRepoRoot();

  const index = loadCatalogIndex(repoRoot, HR_INDEX_FILE);
  if (index === null) {
    console.error('✗ No existe (o está corrupto) el índice. Ejecuta `pnpm hr:generate` primero.');
    process.exit(1);
  }

  const parsed = await parseCatalog<HrFrontmatter>({ repoRoot, globs: HR_GLOBS });

  const topicsCovered = Array.from(new Set(parsed.map((file) => topicFromPath(file.relativePath)))).sort();

  const report: AuditReport = {
    generatedAt: new Date().toISOString(),
    health: buildHealth(index, topicsCovered),
    drift: await buildDrift(repoRoot, index, parsed),
  };

  if (asJson) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    printHumanReport(report);
  }

  process.exit(hasWarnings(report) ? 2 : 0);
}

main().catch((err: unknown) => {
  console.error('✗ audit falló:');
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
