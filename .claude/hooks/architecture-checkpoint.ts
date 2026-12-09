#!/usr/bin/env tsx
/**
 * PreToolUse hook — a one-time NUDGE on creation of NEW files that need a
 * structural reminder. It covers BOTH stacks, and every classification is prefixed
 * `backend-` or `frontend-` so the two never blur.
 *
 * BACKEND:
 *   • an architectural file under backend/src/@(api|app|aurora|bridges)/... — surfaces
 *     the path classification, the relevant `catalyst-project-structure` skill section
 *     (the BACKEND copy, at `backend/.claude/skills/`), and any governing harness rules.
 *   • a MISPLACED e2e/acceptance spec under backend/test/ — fires ONLY when a new
 *     `*.e2e-spec.ts` breaks the `test/acceptance/<bc>/` convention; a correctly placed
 *     spec (or the `app.e2e-spec.ts` scaffold at root) proceeds silently.
 *   • an ADVISORY (non-blocking) note on a new helper under @app/**\/shared/functions/.
 *   • EXEMPT: a unit `*.spec.ts` beside its subject (either stack) — not an
 *     architectural artifact, so it proceeds silently. `*.e2e-spec.ts` is NOT exempt.
 *
 * FRONTEND:
 *   • a file inside a bounded-context module under
 *     frontend/src/app/domains/<domain>/apps/<bc>/<module>/ — classified GENERATED or
 *     HAND-WRITTEN by whether `blueprint/<bc>/<module>.module.yaml` exists, exactly as the
 *     backend aggregate branch does. Points at the FRONTEND `catalyst-project-structure`.
 *   • a file under frontend/libs/ui/ — vendored Spartan Helm; a Spartan update
 *     overwrites local edits, so the nudge is about the cost, not a prohibition.
 *   • a file under frontend/src/@aurora/ — the frontend framework layer, and a new
 *     component also owes a `*.stories.ts`.
 *
 * It nudges ONCE per path per session, then lets the model proceed.
 *
 * NOTE on the two `catalyst-project-structure` skills: frontend and backend each have
 * their own, with different content. Every message below names which one it means.
 *
 * This is a NUDGE, NOT a verification gate. There is NO verification signal
 * between attempts: the path is cached at the FIRST block (before `exit(2)`), so
 * an identical retry to the SAME path proceeds with nothing consulted. The value
 * is the one-shot context injection at the moment a new architectural file is
 * about to be created — not hard prevention. The REAL enforcement for mechanical
 * rules is the content-guard (`harness-rules-content-guard.ts`) plus
 * `pnpm hr:check` over the working tree; this hook only makes sure the model
 * sees the structural context before it writes.
 *
 * Hook contract:
 *   - Receives `{ tool_name, tool_input, ... }` via stdin (Claude Code).
 *   - Exit 0 → tool proceeds.
 *   - Exit 2 + stderr → tool blocked once, message shown to the AI.
 *
 * One-nudge-per-path-per-session semantics:
 *   - The first Write to a NEW architectural path is blocked once with a message
 *     pointing the model to the catalyst-project-structure skill for its stack.
 *   - The path is appended to a per-project state file
 *     (`.claude/.cache/architecture-checkpoint.txt`) BEFORE the block. On retry to
 *     the same path the hook allows the write — there is no check that the skill
 *     was actually consulted; the cache simply ensures the nudge fires at most
 *     once per path.
 *   - The state file is wiped on `SessionStart` (see `.claude/settings.json`),
 *     so each new session starts with a clean slate. This is essential: without
 *     the wipe, the hook would silently degrade over time as the cache accumulated
 *     every architectural path ever created in the project.
 *   - Edits to EXISTING files are never intercepted — `@aurora-catalyst-generated`
 *     header files are fully editable; the Catalyst CLI's `.origin` reconciliation handles regen.
 *
 * Path-shape detection — the target path classifies as exactly one of:
 *       backend-aggregate          `@(api|app)/<bc>/<folder>/...` WITH a matching
 *                                  `blueprint/<bc>/<folder>.module.yaml`.
 *       backend-hand-written-flow  same shape, no matching YAML — a protocol-flow
 *                                  folder (e.g. `oauth-flows`).
 *       backend-cross-bc           `@bridges/...`.
 *       backend-framework          `backend/src/@aurora/...`.
 *       backend-misplaced-e2e      a new `*.e2e-spec.ts` outside `test/acceptance/<bc>/`.
 *       frontend-generated         `apps/<bc>/<module>/...` WITH a matching YAML.
 *       frontend-hand-written      same shape, no matching YAML — a bespoke module.
 *       frontend-vendored-ui       `frontend/libs/ui/...`.
 *       frontend-framework         `frontend/src/@aurora/...`.
 *   The two `@aurora` territories are DIFFERENT layers on different stacks; their
 *   patterns are anchored on `backend/` and `frontend/` so they cannot cross.
 *   The block message is tailored to the classification, pointing the model at
 *   the SPECIFIC skill section relevant to the new file.
 *
 * Failsafe: any error in the hook itself exits 0 (never block on hook bugs).
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  loadCatalogIndex,
  rulesByPath,
  toRepoRelative,
} from '../../scripts/_catalog-runtime/index.ts';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';
import type { IndexedRule, RuleDetect } from '../../scripts/_catalog-runtime/types.ts';

const HR_INDEX_FILE = 'blueprint/harness-rules-index.json';

interface ContentViolation {
  id: string;
  message: string;
}

interface HookInput {
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    content?: string;
  };
  cwd?: string;
}

type PathClassification =
  | { kind: 'backend-aggregate'; bc: string; aggregate: string }
  | { kind: 'backend-hand-written-flow'; bc: string; flow: string; layer: 'api' | 'app' }
  | { kind: 'backend-cross-bc' }
  | { kind: 'backend-framework' }
  | { kind: 'backend-misplaced-e2e' }
  | { kind: 'frontend-generated'; bc: string; module: string }
  | { kind: 'frontend-hand-written'; bc: string; module: string }
  | { kind: 'frontend-vendored-ui' }
  | { kind: 'frontend-framework' }
  | { kind: 'unknown' };

const MODULE_FILE_SUFFIX = '.module.yaml';

const WATCHED_PATTERN = /backend\/src\/@(api|app|aurora|bridges)\//;
const API_APP_BC_FOLDER = /backend\/src\/@(api|app)\/([^/]+)\/([^/]+)\//;
const BRIDGES_PATTERN = /backend\/src\/@bridges\//;
const AURORA_PATTERN = /backend\/src\/@aurora\//;

// A NEW `*.e2e-spec.ts` under backend/test/ is "well placed" only as the app-level
// scaffold (`test/app.e2e-spec.ts`) or under a BC folder (`test/acceptance/<bc>/…`).
// Anything else is misplaced and gets nudged toward the convention.
// See skill catalyst-project-structure (BACKEND) → "Test file placement".
const TEST_E2E_PATTERN = /backend\/test\/.*\.e2e-spec\.ts$/;
const TEST_E2E_WELL_PLACED =
  /backend\/test\/(app\.e2e-spec\.ts$|acceptance\/[^/]+\/.+\.e2e-spec\.ts$)/;

// A unit spec beside its subject (`*.spec.ts` under either `src/` tree, NOT an
// `*.e2e-spec.ts`) is not an architectural artifact — the root CLAUDE.md gate says
// so explicitly — and the structural nudge has nothing to tell it. TDD writes the
// spec FIRST, so nudging it would fire on every Medium/Complex change for nothing.
const UNIT_SPEC_PATTERN = /(backend|frontend)\/src\/.*(?<!\.e2e-spec)\.spec\.ts$/;

// A NEW *.function.ts (not a spec) under @app/**/shared/functions/ triggers an
// ADVISORY nudge: the scope decision tree (module vs BC vs core-back)
// and the mandatory two-barrel requirement.
// See skill catalyst-project-structure (BACKEND) → "Auxiliary / helper functions — placement by scope".
const HELPER_FUNCTION_PATTERN = /@app\/.*\/shared\/functions\/[^/]+\.function\.ts$/;

// ── Frontend territories ─────────────────────────────────────────────────────
// Three path shapes, each with a distinct reason to interrupt a NEW file:
//   • a module under a bounded context — most of it is `catalyst generate` output
//   • `libs/ui/` — Spartan Helm, vendored; a Spartan update overwrites local edits
//   • `src/@aurora/` — the frontend framework layer
//
// Deliberately NOT watched: placement inside a module (`features/` vs
// `data-access/`). Measured against the real tree, that convention has legitimate
// exceptions everywhere — 5 components sit at module root, `*.derive.ts` lives in
// `data-access/` (5), `ui/` (9), `features/` (5) and `dialogs/` (2) alike. Bespoke
// modules (report-catalog, dashboard, assistant) are allowed not to look like the
// generated CRUD shape, so a path rule would fire on legitimate code.
const FRONTEND_MODULE_PATTERN =
  /frontend\/src\/app\/domains\/[^/]+\/apps\/([^/]+)\/([^/]+)\//;

// Second-level folders that are NOT modules: cross-module code for the whole
// bounded context, the frontend analogue of backend's `@app/<bc>/shared/functions/`.
// Without this carve-out they classify as a hand-written MODULE and the nudge says
// "declare it in blueprint/<bc>/ and run the CLI" — nonsense for a validator or a widget.
// Measured: of the 92 second-level folders, exactly these names lack a YAML for a
// reason other than being hand-written modules (iam/shared, iam/widgets, o-auth/widgets,
// queue-manager/widgets, reporting/widgets). The other 13 YAML-less folders — report-catalog,
// launchpad, assistant, the pivot modules — ARE modules, and the nudge is correct for them.
const FRONTEND_NON_MODULE_FOLDERS = new Set(['shared', 'widgets']);
const FRONTEND_VENDORED_UI_PATTERN = /frontend\/libs\/ui\//;
// Anchored on `frontend/` so it never collides with `backend/src/@aurora/`, which
// the hook already classifies as its own (differently-messaged) territory.
const FRONTEND_FRAMEWORK_PATTERN = /frontend\/src\/@aurora\//;

if (isInvokedDirectly()) main();

/**
 * Extracts `{ bc, module }` from a path inside a frontend bounded-context module,
 * or `null` when the path is not module territory.
 *
 * Requires a segment AFTER the module, so a BC-level file (`apps/iam/iam.navigation.ts`)
 * returns null: those belong to the context, not to a module, and the CLI owns them
 * wholesale. Exported as a pure function for unit testing.
 */
export function parseFrontendModulePath(
  filePath: string,
): { bc: string; module: string } | null {
  const match = filePath.match(FRONTEND_MODULE_PATTERN);
  if (!match) return null;
  if (FRONTEND_NON_MODULE_FOLDERS.has(match[2])) return null;
  return { bc: match[1], module: match[2] };
}

/**
 * True for the vendored Spartan Helm tree (`frontend/libs/ui/`). NOT true for a
 * module's own `ui/` subdirectory, which is ordinary application code.
 */
export function isVendoredUiPath(filePath: string): boolean {
  return FRONTEND_VENDORED_UI_PATTERN.test(filePath);
}

/** True for the frontend framework layer (`frontend/src/@aurora/`). */
export function isFrontendFrameworkPath(filePath: string): boolean {
  return FRONTEND_FRAMEWORK_PATTERN.test(filePath);
}

/**
 * True for a unit spec (`*.spec.ts`, not `*.e2e-spec.ts`) under `backend/src/` or
 * `frontend/src/`. Such a file is exempt from the structural nudge. Exported as a
 * pure predicate for unit testing.
 */
export function isUnitSpecPath(filePath: string): boolean {
  return UNIT_SPEC_PATTERN.test(filePath);
}

/**
 * True when a `*.e2e-spec.ts` under backend/test/ violates the
 * `test/acceptance/<bc>/` convention — i.e. it is neither the `app.e2e-spec.ts`
 * scaffold at root nor placed under a BC folder. Exported as a pure predicate so
 * it can be unit-tested without invoking the hook (see
 * `architecture-checkpoint.test.ts`).
 */
export function isMisplacedE2eSpec(filePath: string): boolean {
  return TEST_E2E_PATTERN.test(filePath) && !TEST_E2E_WELL_PLACED.test(filePath);
}

/**
 * True when the target file is a NEW helper function implementation (non-spec)
 * under @app\/**\/shared/functions/ — triggers an ADVISORY nudge pointing at
 * the scope decision tree and the mandatory two-barrel requirement documented in
 * skill 'catalyst-project-structure' (backend) → "Auxiliary / helper functions — placement
 * by scope". Exported as a pure predicate for unit testing.
 */
export function isHelperFunctionPath(filePath: string): boolean {
  return HELPER_FUNCTION_PATTERN.test(filePath);
}

/**
 * Run main() ONLY when this file is the process entrypoint (the real hook
 * invocation via `npx tsx architecture-checkpoint.ts`), NOT when it is imported
 * (e.g. by the unit test). Without this guard, importing the module to test
 * `isMisplacedE2eSpec` would execute main() and block on `readFileSync(0)`.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    // Resolution failure → default to NOT running main(). This upholds the
    // "never block on hook bugs" failsafe (line 49): an errored guard must never
    // be the reason a blocking exit(2) fires. A missed advisory nudge is the
    // acceptable degradation; do NOT flip this to `true`.
    return false;
  }
}

function main(): void {
  let raw = '';
  try {
    raw = readFileSync(0, 'utf-8');
  } catch {
    process.exit(0);
  }

  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    process.exit(0);
  }

  if (input.tool_name !== 'Write') process.exit(0);
  const rawFilePath = input.tool_input?.file_path;
  if (!rawFilePath) process.exit(0);
  // A unit spec beside its subject never needs the structural nudge (see
  // UNIT_SPEC_PATTERN). The misplaced-e2e gate below is unaffected: it only
  // matches `*.e2e-spec.ts`.
  if (isUnitSpecPath(rawFilePath)) process.exit(0);

  // Three independent gates feed this hook:
  //   • an architectural file under backend/src/@(api|app|aurora|bridges)/ (always nudged once)
  //   • a MISPLACED new e2e spec under backend/test/ — nudged ONLY when it breaks the
  //     test/acceptance/<bc>/ convention; a correctly placed spec proceeds silently.
  //   • a new *.function.ts under @app/**/shared/functions/ — ADVISORY only (no block).
  const isArchitecturalSrc = WATCHED_PATTERN.test(rawFilePath);
  const isMisplacedE2e = isMisplacedE2eSpec(rawFilePath);
  const isHelperFunction = isHelperFunctionPath(rawFilePath);
  // Frontend counterpart of `isArchitecturalSrc`: a new file in one of the three
  // watched frontend territories (module under a BC, vendored Spartan, framework layer).
  const isFrontendWatched =
    parseFrontendModulePath(rawFilePath) !== null ||
    isVendoredUiPath(rawFilePath) ||
    isFrontendFrameworkPath(rawFilePath);

  if (!isArchitecturalSrc && !isMisplacedE2e && !isHelperFunction && !isFrontendWatched) {
    process.exit(0);
  }

  // Resolve to an absolute path against the TRUE repo root before the
  // new-vs-existing `existsSync` check. Today's `file_path` is already absolute
  // (no-op), but a relative path would otherwise be resolved against the hook's
  // cwd and misjudge new-vs-existing — mirroring how the HR lookup below
  // relativizes against `findRepoRoot()`. Degrade to the raw path if the repo
  // root cannot be located, preserving the prior behavior.
  let filePath = rawFilePath;
  if (!isAbsolute(filePath)) {
    try {
      filePath = resolve(findRepoRoot(), rawFilePath);
    } catch {
      filePath = rawFilePath;
    }
  }

  // Editing an existing file is fine — the @aurora-catalyst-generated header
  // is editable; .origin reconciliation handles regen.
  if (existsSync(filePath)) process.exit(0);

  // Advisory-only gate (informational, never blocks): nudge scope decision tree when
  // a NEW helper function is created. Emits to stderr and exits 0 — does NOT block.
  if (isHelperFunction) {
    process.stderr.write(buildHelperFunctionAdvisory(filePath));
    process.exit(0);
  }

  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
  const stateFile = resolve(projectDir, '.claude/.cache/architecture-checkpoint.txt');

  // Allow if this exact path was already nudged earlier this session. There is
  // NO verification signal between attempts — the cache only guarantees the nudge
  // fires at most once per path; a retry to the same path simply proceeds.
  if (existsSync(stateFile)) {
    const nudgedPaths = readFileSync(stateFile, 'utf-8').split('\n').filter(Boolean);
    if (nudgedPaths.includes(filePath)) process.exit(0);
  }

  // Record this path BEFORE the block so a retry to the same path proceeds (the
  // nudge fires once per path per session).
  try {
    mkdirSync(dirname(stateFile), { recursive: true });
    const existing = existsSync(stateFile) ? readFileSync(stateFile, 'utf-8') : '';
    writeFileSync(stateFile, existing + filePath + '\n');
  } catch {
    // Non-fatal — proceed to block message anyway.
  }

  const classification: PathClassification = isMisplacedE2e
    ? { kind: 'backend-misplaced-e2e' }
    : classifyPath(filePath, projectDir);
  // Rule-aware messaging: resolve the active HR rules that GOVERN this path and
  // surface their IDs in the (already-firing) block message. This adds NO new
  // blocking condition — the exit(2) below stays governed solely by the
  // structural gate above. The lookup is FULLY ISOLATED (its own try/catch
  // returning `[]`), so a missing/corrupt/malformed index — or any throw inside
  // it — degrades to an empty HR list and the structural block STILL fires. The
  // message is byte-identical to the pre-HR behavior when the list is empty.
  const governingHrIds = resolveGoverningHrIds(filePath);
  // Surface, in this SAME first block message, any content-detectable violation
  // the about-to-be-written content would trip — so the model sees the structural
  // objection AND the content objection in one shot. This is an isolated lookup
  // (its own try/catch → []), so it can NEVER suppress or alter the structural
  // exit(2) below; it only enriches the message.
  const contentViolations = resolveContentViolations(filePath, input.tool_input?.content ?? '');
  process.stderr.write(
    buildMessage(filePath, classification, governingHrIds, contentViolations),
  );
  process.exit(2);
}

/**
 * Read-only lookup of the active Harness Rules whose `paths` globs match the
 * target file. REUSES the shared catalog runtime (`loadCatalogIndex`,
 * `rulesByPath`, `toRepoRelative`) plus the canonical `findRepoRoot`.
 *
 * The ENTIRE body is wrapped so it returns `[]` on ANY failure — missing/corrupt
 * index, repo root not found, or an unexpected throw. This is what guarantees a
 * problem in the HR lookup can NEVER suppress or alter the structural exit(2)
 * that follows the call site.
 */
function resolveGoverningHrIds(filePath: string): string[] {
  try {
    const repoRoot = findRepoRoot();
    const index = loadCatalogIndex(repoRoot, HR_INDEX_FILE);
    if (index === null) return [];
    // Rule `paths` globs are repo-relative and anchored (`^…$`); the hook
    // receives an ABSOLUTE `file_path`. Relativize against the TRUE repo root.
    const relativePath = toRepoRelative(repoRoot, filePath);
    const matched: IndexedRule[] = rulesByPath(index, [relativePath]);
    return matched
      .filter((rule) => rule.state === 'active')
      .map((rule) => rule.id)
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

/**
 * Read-only lookup of CONTENT violations the about-to-be-written `content` would
 * trip: for the active HR rules that govern this path AND declare a usable
 * `detect` (the same filter the content-guard's `activeDetect` applies), keep the
 * ones whose `detect.pattern` is a substring of `content`. Returns each such
 * rule's id + its `detect.message` so the checkpoint can surface the content
 * objection in its FIRST block message, alongside the governing-HR-id section.
 *
 * This adds NO new blocking condition — it only enriches a message on an
 * already-structurally-blocked Write. Like `resolveGoverningHrIds`, the ENTIRE
 * body is wrapped so it returns `[]` on ANY failure (missing/corrupt/malformed
 * index, repo root not found, or any throw), so a problem here can NEVER suppress
 * or alter the structural exit(2). An absent/empty `content` yields `[]`.
 */
function resolveContentViolations(filePath: string, content: string): ContentViolation[] {
  try {
    if (content.length === 0) return [];
    const repoRoot = findRepoRoot();
    const index = loadCatalogIndex(repoRoot, HR_INDEX_FILE);
    if (index === null) return [];
    const relativePath = toRepoRelative(repoRoot, filePath);
    const matched: IndexedRule[] = rulesByPath(index, [relativePath]);
    const violations: ContentViolation[] = [];
    for (const rule of matched) {
      const detect = activeDetect(rule);
      if (detect === null) continue;
      if (content.includes(detect.pattern)) {
        violations.push({ id: rule.id, message: detect.message });
      }
    }
    return violations.sort((a, b) => a.id.localeCompare(b.id));
  } catch {
    return [];
  }
}

/**
 * Returns the rule's `detect` contract only when the rule is active AND declares
 * a usable `detect` (non-empty `pattern` and `message`); otherwise `null`. This
 * mirrors the content-guard's `activeDetect` filter so both hooks agree on which
 * rules carry a mechanical content check. The index is genuinely external JSON,
 * so the shape is narrowed at runtime here (honest boundary narrowing).
 */
function activeDetect(rule: IndexedRule): RuleDetect | null {
  if (rule.state !== 'active') return null;
  const detect = rule.detect;
  if (detect === undefined) return null;
  if (typeof detect.pattern !== 'string' || detect.pattern.length === 0) return null;
  if (typeof detect.message !== 'string' || detect.message.length === 0) return null;
  return detect;
}

/**
 * Decides which territory a path belongs to, and therefore which message the model
 * gets. This is the load-bearing decision of the hook — everything else formats it.
 *
 * Two branches probe the filesystem for `blueprint/<bc>/<name>.module.yaml`, one per
 * stack. Those lookups are what distinguish "the CLI owns this, edit the YAML" from
 * "this is yours, place it as you see fit", so a swapped argument or an inverted
 * check would silently hand the model the opposite advice. Exported with an explicit
 * `projectDir` so both branches can be exercised against a fixture tree — see
 * `architecture-checkpoint.test.ts`.
 */
export function classifyPath(filePath: string, projectDir: string): PathClassification {
  // Frontend first — the three patterns are anchored on `frontend/`, so they can
  // never overlap with the backend ones below.
  if (isVendoredUiPath(filePath)) return { kind: 'frontend-vendored-ui' };
  if (isFrontendFrameworkPath(filePath)) return { kind: 'frontend-framework' };

  const frontendModule = parseFrontendModulePath(filePath);
  if (frontendModule) {
    // Same test the backend `aggregate` branch uses: a matching YAML means the CLI
    // owns this module, so the new file almost certainly belongs in the schema.
    const aggregateYaml = resolve(
      projectDir,
      'blueprint',
      frontendModule.bc,
      `${frontendModule.module}${MODULE_FILE_SUFFIX}`,
    );
    return existsSync(aggregateYaml)
      ? { kind: 'frontend-generated', ...frontendModule }
      : { kind: 'frontend-hand-written', ...frontendModule };
  }

  const apiAppMatch = filePath.match(API_APP_BC_FOLDER);
  if (apiAppMatch) {
    const [, layer, bc, folder] = apiAppMatch;
    const aggregateYaml = resolve(projectDir, 'blueprint', bc, `${folder}${MODULE_FILE_SUFFIX}`);
    if (existsSync(aggregateYaml)) {
      return { kind: 'backend-aggregate', bc, aggregate: folder };
    }
    // No matching YAML → hand-written flow OR a BC whose YAML uses subdirs.
    // Quick sanity check: if blueprint/<bc>/ exists but no <folder>.module.yaml,
    // treat as hand-written. If the BC dir does not exist at all, fall through.
    const bcDir = resolve(projectDir, 'blueprint', bc);
    if (existsSync(bcDir) && listYamlAggregates(bcDir).length > 0) {
      return {
        kind: 'backend-hand-written-flow',
        bc,
        flow: folder,
        layer: layer as 'api' | 'app',
      };
    }
  }

  if (BRIDGES_PATTERN.test(filePath)) return { kind: 'backend-cross-bc' };
  if (AURORA_PATTERN.test(filePath)) return { kind: 'backend-framework' };

  return { kind: 'unknown' };
}

function listYamlAggregates(bcDir: string): string[] {
  try {
    return readdirSync(bcDir)
      .filter((name) => name.endsWith(MODULE_FILE_SUFFIX))
      .map((name) => name.slice(0, -MODULE_FILE_SUFFIX.length));
  } catch {
    return [];
  }
}

/**
 * Builds the ADVISORY (non-blocking) message emitted when a new helper function
 * file is written under @app\/**\/shared/functions/. Exits 0 — never blocks.
 */
function buildHelperFunctionAdvisory(filePath: string): string {
  const lines = [
    '',
    'ℹ️  Helper function advisory · new file under @app/**/shared/functions/',
    `   Target: ${filePath}`,
    '',
    'Antes de continuar, verifica el alcance de esta función según el árbol de decisión',
    "documentado en skill 'catalyst-project-structure' (backend) → \"Auxiliary / helper functions — placement by scope\":",
    '',
    '  1. Usada por UN SOLO módulo         → @app/<bc>/<module>/shared/functions/<bc>-<verb>-<noun>.function.ts  ✓',
    '  2. Usada por VARIOS módulos del MISMO BC → @app/<bc>/shared/functions/<bc>-<verb>-<noun>.function.ts',
    '  3. Usada por VARIOS bounded contexts → NO vive en @app/; crear una tarea concreta para subirla a @aurorajs.dev/core-back',
    '',
    'Convención: archivo <bc>-<verbo>-<sustantivo>.function.ts · símbolo <bc><Verbo><Sustantivo> (camelCase, bc-prefijado).',
    '',
    'Barrels OBLIGATORIOS al crear un directorio shared/functions/ nuevo:',
    '  • shared/functions/index.ts  — re-exporta cada *.function.ts',
    '  • shared/index.ts            — re-exporta ./functions (y cualquier ./services hermano)',
    '',
    'Advisory únicamente — el Write continúa.',
    '',
  ];
  return lines.join('\n');
}

function buildMessage(
  filePath: string,
  classification: PathClassification,
  governingHrIds: string[],
  contentViolations: ContentViolation[],
): string {
  const scope = scopeLabelFor(classification);
  const header = `
🏗 Architecture checkpoint · new file under ${scope}
   Target: ${filePath}
   Type:   ${describeClassification(classification)}
`;

  const body = bodyFor(classification);

  // Emitted ONLY when at least one active HR governs this path. When empty (no
  // match, or HR index absent/corrupt), this contributes the empty string and
  // the message is byte-identical to the pre-HR baseline.
  const harnessRulesSection =
    governingHrIds.length > 0
      ? `   Harness rules que gobiernan este path: ${governingHrIds.join(', ')} — consúltalas.\n`
      : '';

  // Emitted ONLY when the about-to-be-written content trips a governing rule's
  // mechanical `detect.pattern`. When empty (no content violation, content
  // absent, or HR index absent/corrupt), this contributes the empty string and
  // the message stays byte-identical to the structural-only / HR-id-only baseline.
  const contentViolationSection =
    contentViolations.length > 0
      ? `   Violaciones de contenido detectadas (corrígelas ANTES de reintentar):\n${contentViolations
          .map((violation) => `     • ${violation.id}: ${violation.message}`)
          .join('\n')}\n`
      : '';

  return (
    header +
    body +
    harnessRulesSection +
    contentViolationSection +
    `   Nudge único por sesión — reintenta el Write tras consultar lo anterior.\n`
  );
}

/**
 * The directory the header line names, so the message says where you are before it
 * says what to do. Frontend territories each have their own root; everything
 * backend collapses to `backend/src/` except the misplaced-test case.
 */
function scopeLabelFor(c: PathClassification): string {
  switch (c.kind) {
    case 'backend-misplaced-e2e':
      return 'backend/test/';
    case 'frontend-generated':
    case 'frontend-hand-written':
      return 'frontend/src/app/domains/';
    case 'frontend-vendored-ui':
      return 'frontend/libs/ui/';
    case 'frontend-framework':
      return 'frontend/src/@aurora/';
    default:
      return 'backend/src/';
  }
}

function describeClassification(c: PathClassification): string {
  switch (c.kind) {
    case 'backend-aggregate':
      return `Catalyst-generated aggregate territory (${c.bc}/${c.aggregate})`;
    case 'backend-hand-written-flow':
      return `HAND-WRITTEN protocol-flow (${c.bc}/${c.flow}, layer @${c.layer})`;
    case 'backend-cross-bc':
      return 'Cross-BC bridge / port / adapter';
    case 'backend-framework':
      return 'Framework / shared infrastructure (@aurora)';
    case 'backend-misplaced-e2e':
      return 'MISPLACED e2e/acceptance test (belongs under test/acceptance/<bc>/)';
    case 'frontend-generated':
      return `Catalyst-generated frontend module (${c.bc}/${c.module})`;
    case 'frontend-hand-written':
      return `HAND-WRITTEN frontend module (${c.bc}/${c.module}, no matching YAML)`;
    case 'frontend-vendored-ui':
      return 'Vendored Spartan Helm component (libs/ui)';
    case 'frontend-framework':
      return 'Frontend framework / shared layer (@aurora)';
    case 'unknown':
      return 'Unclassified path under backend/src/';
  }
}

function bodyFor(c: PathClassification): string {
  if (c.kind === 'backend-misplaced-e2e') {
    return `
This is an e2e/acceptance spec outside the convention. BC e2e tests live under
\`backend/test/acceptance/<bc>/\` (one folder per bounded context), NOT loose in \`test/\`.
  • Skill 'catalyst-project-structure' (backend) → "Test file placement"
  • Move it under \`test/acceptance/<bc>/\` — name the folder after the blueprint BC, or after the
    @aurora/@app module for hand-written features with no blueprint entry (e.g. \`authentication\`).
    The \`app.e2e-spec.ts\` scaffold is the ONLY spec that stays at \`test/\` root.
  • Import via the \`@\`-aliases (@api/@app/@aurora/@bridges/@config), not relative \`../src/…\`.
`;
  }

  if (c.kind === 'frontend-generated') {
    return `
Frontend module under a Catalyst-managed aggregate (\`${c.bc}/${c.module}\`) — \`blueprint/${c.bc}/${c.module}.module.yaml\`
exists, so most of this module is \`catalyst generate\` output (74% of files under \`apps/\` are).
  • Schema-first: if the change is CRUD-shaped, edit the YAML and regenerate rather than hand-writing.
  • Skill 'catalyst-project-structure' (frontend) → "Bounded Context Structure" for the real file
    inventory: \`features/\`, \`data-access/\`, \`columns.ts\`, \`list-config.ts\`, \`detail-config.ts\`.
  • \`@aurora-catalyst-generated\` files ARE editable (.origin reconciles) — do NOT create a shadow module.
`;
  }

  if (c.kind === 'frontend-hand-written') {
    return `
Frontend module \`${c.bc}/${c.module}\` with NO matching \`blueprint/${c.bc}/${c.module}.module.yaml\` — hand-written territory.
  • Bespoke modules are allowed not to follow the generated CRUD shape (report-catalog, assistant and
    dashboard don't). Placement inside the module is your call.
  • Skill 'catalyst-project-structure' (frontend) → "Decision Tree" for the shapes that DO have a
    convention: \`*.page.ts\` for non-CRUD screens, \`*.derive.ts\` for logic you want to unit-test,
    \`*.fetcher.ts\` when the GraphQL response is not a CRUD entity.
  • If this SHOULD be a generated module, declare it in \`blueprint/${c.bc}/\` first and run the CLI.
`;
  }

  if (c.kind === 'frontend-vendored-ui') {
    return `
Path in \`frontend/libs/ui/\` — vendored Spartan Helm, managed by the Spartan CLI.
  • This tree is NOT frozen (it carries local fixes and hand-added components), but a Spartan update
    OVERWRITES local changes and you must re-apply them. Mark the customization clearly.
  • Prefer composing AROUND a Helm component over editing it when both are viable.
  • Skill 'spartan' for Brain/Helm APIs; skill 'catalyst-project-structure' (frontend) → "libs/ui".
`;
  }

  if (c.kind === 'frontend-framework') {
    return `
Path in \`frontend/src/@aurora/\` — the frontend framework layer (300 files, single barrel \`@aurora\`).
  • This is the framework layer: generalize, and ask "who else needs this?". If you are solving one
    screen's problem, it probably belongs in that screen's module instead.
  • A new component in \`@aurora/components/\` ALSO needs its \`*.stories.ts\` — skill
    'catalyst-component-story-composer' (it starts by reading the component, and demands semantic intent).
  • Skill 'catalyst-project-structure' (frontend) → "The @aurora/ framework layer" for what goes where.
`;
  }

  if (c.kind === 'backend-hand-written-flow') {
    return `
Hand-written protocol-flow under \`@${c.layer}/${c.bc}/${c.flow}/\` — not a Catalyst aggregate; it
follows the SAME barrel-and-spread convention as Catalyst aggregates. Before writing, read:
  • Skill 'catalyst-project-structure' (backend) → "Hand-written protocol-flow endpoints (non-aggregate)"
  • Skill 'catalyst-handler-composer' → "Composite handlers" (if exposed over BOTH REST + GraphQL)
Don't create a dedicated \`<flow>.module.ts\` — register via barrel-and-spread in \`${c.bc}.module.ts\`.
Don't place \`*.controller.ts\` / \`*.resolver.ts\` flat in the flow root — use \`controllers/\` and \`resolvers/\` subdirs.
`;
  }

  if (c.kind === 'backend-aggregate') {
    return `
Path under a Catalyst-managed aggregate (\`${c.bc}/${c.aggregate}\`) — most code here is CLI-generated.
  • Skill 'catalyst-project-structure' (backend) → "Decision trees" → "I need a new file. Where does it go?"
  • CRUD on the aggregate → edit \`blueprint/${c.bc}/${c.aggregate}.module.yaml\` and run
    \`catalyst generate back module --name=${c.bc}/${c.aggregate} --force\`.
  • \`@aurora-catalyst-generated\` files ARE editable (.origin reconciles) — do NOT create a shadow module.
`;
  }

  if (c.kind === 'backend-cross-bc') {
    return `
Path in \`@bridges/\` — cross-BC port / adapter / bridge.
  • Skill 'catalyst-cross-bounded-context-ports' (REQUIRED): the 4-file pattern (port + token + adapter + bridge).
  • Direction: the port lives in the CONSUMER's territory, the adapter in the SUPPLIER's. Don't flip them.
`;
  }

  if (c.kind === 'backend-framework') {
    return `
Path in \`@aurora/\` — framework / shared infrastructure (hand-written, owned by the project; edit freely).
  • Skill 'catalyst-project-structure' (backend) for placement (decorators in \`@aurora/decorators/\`, modules in \`@aurora/modules/<feature>/\`).
  • Guard / interceptor / pipe / decorator? → Skill 'catalyst-nestjs-primitives' (reuse-first gate + dual-context pattern).
`;
  }

  return `
Unclassified path under \`backend/src/\`. Read Skill 'catalyst-project-structure' (backend) and verify the layer
(\`@api\` / \`@app\` / \`@aurora\` / \`@bridges\`) and the file-name convention before retrying the Write.
`;
}
