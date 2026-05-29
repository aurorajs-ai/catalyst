#!/usr/bin/env tsx
/**
 * PreToolUse hook — interrupts creation of NEW architectural files in
 * backend/src/@(api|app|aurora|bridges)/... until the model has verified the
 * target location with the `catalyst-project-structure` skill.
 *
 * Hook contract:
 *   - Receives `{ tool_name, tool_input, ... }` via stdin (Claude Code).
 *   - Exit 0 → tool proceeds.
 *   - Exit 2 + stderr → tool blocked, message shown to the AI.
 *
 * Block-once-per-path-per-session semantics:
 *   - The first Write to a NEW architectural path is blocked with a message
 *     pointing the model to the catalyst-project-structure skill.
 *   - The path is appended to a per-project state file
 *     (`.claude/.cache/architecture-checkpoint.txt`). On retry to the same path,
 *     the hook allows the write (assumes the skill was consulted between attempts).
 *   - The state file is wiped on `SessionStart` (see `.claude/settings.json`),
 *     so each new session starts with a clean slate. This is essential: without
 *     the wipe, the hook would silently degrade over time as the cache accumulated
 *     every architectural path ever created in the project.
 *   - Edits to EXISTING files are never intercepted — `@aurora-catalyst-generated`
 *     header files are fully editable; Cliter's `.origin` reconciliation handles regen.
 *
 * Path-shape detection:
 *   - The hook classifies the target path as one of:
 *       1. AGGREGATE (Cliter-generated territory) — `@(api|app)/<bc>/<folder>/...`
 *          where `cliter/<bc>/<folder>.aurora.yaml` exists.
 *       2. HAND-WRITTEN FLOW — same path shape, but no matching YAML. The folder
 *          name is a hand-written protocol-flow (e.g., `oauth-flows`).
 *       3. CROSS-BC PORT — `@bridges/...`.
 *       4. FRAMEWORK / SHARED — `@aurora/...`.
 *   - The block message is tailored to the classification, pointing the model at
 *     the SPECIFIC skill section relevant to the new file.
 *
 * Failsafe: any error in the hook itself exits 0 (never block on hook bugs).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  loadCatalogIndex,
  rulesByPath,
  toRepoRelative,
} from '../../scripts/_catalog-runtime/index.ts';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';
import type { IndexedRule } from '../../scripts/_catalog-runtime/types.ts';

const HR_INDEX_FILE = 'cliter/harness-rules-index.json';

interface HookInput {
  tool_name?: string;
  tool_input?: {
    file_path?: string;
    content?: string;
  };
  cwd?: string;
}

type PathClassification =
  | { kind: 'aggregate'; bc: string; aggregate: string }
  | { kind: 'hand-written-flow'; bc: string; flow: string; layer: 'api' | 'app' }
  | { kind: 'cross-bc' }
  | { kind: 'framework' }
  | { kind: 'unknown' };

const WATCHED_PATTERN = /backend\/src\/@(api|app|aurora|bridges)\//;
const API_APP_BC_FOLDER = /backend\/src\/@(api|app)\/([^/]+)\/([^/]+)\//;
const BRIDGES_PATTERN = /backend\/src\/@bridges\//;
const AURORA_PATTERN = /backend\/src\/@aurora\//;

main();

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
  const filePath = input.tool_input?.file_path;
  if (!filePath) process.exit(0);
  if (!WATCHED_PATTERN.test(filePath)) process.exit(0);

  // Editing an existing file is fine — the @aurora-catalyst-generated header
  // is editable; .origin reconciliation handles regen.
  if (existsSync(filePath)) process.exit(0);

  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
  const stateFile = resolve(projectDir, '.claude/.cache/architecture-checkpoint.txt');

  // Allow if this exact path was already surfaced by a previous hook trigger.
  // Assumption: between blocks, the model has consulted the skill.
  if (existsSync(stateFile)) {
    const verified = readFileSync(stateFile, 'utf-8').split('\n').filter(Boolean);
    if (verified.includes(filePath)) process.exit(0);
  }

  // Record this path so a retry will succeed.
  try {
    mkdirSync(dirname(stateFile), { recursive: true });
    const existing = existsSync(stateFile) ? readFileSync(stateFile, 'utf-8') : '';
    writeFileSync(stateFile, existing + filePath + '\n');
  } catch {
    // Non-fatal — proceed to block message anyway.
  }

  const classification = classifyPath(filePath, projectDir);
  // Rule-aware messaging: resolve the active HR rules that GOVERN this path and
  // surface their IDs in the (already-firing) block message. This adds NO new
  // blocking condition — the exit(2) below stays governed solely by the
  // structural gate above. The lookup is FULLY ISOLATED (its own try/catch
  // returning `[]`), so a missing/corrupt/malformed index — or any throw inside
  // it — degrades to an empty HR list and the structural block STILL fires. The
  // message is byte-identical to the pre-HR behavior when the list is empty.
  const governingHrIds = resolveGoverningHrIds(filePath);
  process.stderr.write(buildMessage(filePath, classification, governingHrIds));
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

function classifyPath(filePath: string, projectDir: string): PathClassification {
  const apiAppMatch = filePath.match(API_APP_BC_FOLDER);
  if (apiAppMatch) {
    const [, layer, bc, folder] = apiAppMatch;
    const aggregateYaml = resolve(projectDir, 'cliter', bc, `${folder}.aurora.yaml`);
    if (existsSync(aggregateYaml)) {
      return { kind: 'aggregate', bc, aggregate: folder };
    }
    // No matching YAML → hand-written flow OR a BC whose YAML uses subdirs.
    // Quick sanity check: if cliter/<bc>/ exists but no <folder>.aurora.yaml,
    // treat as hand-written. If the BC dir does not exist at all, fall through.
    const bcDir = resolve(projectDir, 'cliter', bc);
    if (existsSync(bcDir) && listYamlAggregates(bcDir).length > 0) {
      return {
        kind: 'hand-written-flow',
        bc,
        flow: folder,
        layer: layer as 'api' | 'app',
      };
    }
  }

  if (BRIDGES_PATTERN.test(filePath)) return { kind: 'cross-bc' };
  if (AURORA_PATTERN.test(filePath)) return { kind: 'framework' };

  return { kind: 'unknown' };
}

function listYamlAggregates(bcDir: string): string[] {
  try {
    return readdirSync(bcDir)
      .filter((name) => name.endsWith('.aurora.yaml'))
      .map((name) => name.replace(/\.aurora\.yaml$/, ''));
  } catch {
    return [];
  }
}

function buildMessage(
  filePath: string,
  classification: PathClassification,
  governingHrIds: string[],
): string {
  const header = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏗  ARCHITECTURE CHECKPOINT — NEW FILE IN BACKEND SOURCE TREE

Target: ${filePath}
Classification: ${describeClassification(classification)}
`;

  const body = bodyFor(classification);

  // Emitted ONLY when at least one active HR governs this path. When empty (no
  // match, or HR index absent/corrupt), this contributes the empty string and
  // the message is byte-identical to the pre-HR baseline.
  const harnessRulesSection =
    governingHrIds.length > 0
      ? `
  Harness rules que gobiernan este path: ${governingHrIds.join(', ')} — consúltalas.
`
      : '';

  return (
    header +
    body +
    harnessRulesSection +
    `

  Retry: This hook will NOT block the same path twice in the same session. After
  consulting the skill(s) above, re-issue the Write.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`
  );
}

function describeClassification(c: PathClassification): string {
  switch (c.kind) {
    case 'aggregate':
      return `Cliter-generated aggregate territory (${c.bc}/${c.aggregate})`;
    case 'hand-written-flow':
      return `HAND-WRITTEN protocol-flow (${c.bc}/${c.flow}, layer @${c.layer})`;
    case 'cross-bc':
      return 'Cross-BC bridge / port / adapter';
    case 'framework':
      return 'Framework / shared infrastructure (@aurora)';
    case 'unknown':
      return 'Unclassified path under backend/src/';
  }
}

function bodyFor(c: PathClassification): string {
  if (c.kind === 'hand-written-flow') {
    return `
STOP. This is HAND-WRITTEN code under \`@${c.layer}/${c.bc}/${c.flow}/\` — NOT a Cliter
aggregate. Hand-written protocol-flows have a SPECIFIC convention that mirrors how Cliter
aggregates are organized. Before writing, you MUST verify:

  1. Skill 'catalyst-project-structure' → section
     "Hand-written protocol-flow endpoints (non-aggregate)". Required structure:
       @api/${c.bc}/${c.flow}/
       ├── index.ts                     ← barrel — exports <Bc>FlowsApi{Controllers,Resolvers,Handlers}
       ├── controllers/                 ← subdir, NOT flat
       ├── resolvers/                   ← subdir, NOT flat
       └── graphql/                     ← subdir for schema fragments

  2. Skill 'catalyst-handler-composer' → section "Composite handlers". If this flow is
     exposed over BOTH REST and GraphQL, the dispatch MUST live in a single composite
     handler at @app/${c.bc}/<feature>/application/<action>/<flow>.handler.ts. Controllers
     and resolvers parse their transport shape and call \`composite.main(input)\`. They
     MUST NOT replicate the dispatch.

  3. The hand-written \`${c.flow}/index.ts\` is imported by the Cliter-generated
     \`${c.bc}.module.ts\` in a manually-maintained section. The module spreads
     \`...${c.bc}FlowsApiControllers\` / \`...${c.bc}FlowsApiResolvers\` / \`...${c.bc}FlowsApiHandlers\`
     into its arrays. Do NOT create a dedicated \`<flow>.module.ts\` — every Cliter aggregate
     uses the barrel-and-spread pattern; hand-written flows MUST follow the same convention.

If you find yourself about to write a flat file (e.g., \`${c.flow}/foo.controller.ts\`
directly in the flow root, NOT under \`controllers/\`), STOP and apply the canonical
subdirs structure.
`;
  }

  if (c.kind === 'aggregate') {
    return `
This path is under a Cliter-managed aggregate (\`${c.bc}/${c.aggregate}\`). Most code
here should be CLI-generated, not hand-written.

  1. Skill 'catalyst-project-structure' → "Decision trees" → "I need a new file. Where
     does it go?". If this is CRUD on an aggregate, edit \`cliter/${c.bc}/${c.aggregate}.aurora.yaml\`
     and run \`catalyst load back module --name=${c.bc}/${c.aggregate} --force\`. The CLI
     will produce the file in the right place.

  2. If this is an \`additionalApis\` operation, declare it in the YAML and follow the
     scaffold-refinement workflow in 'catalyst-handler-composer'.

  3. SHADOW MODULE check: files with header \`@aurora-catalyst-generated\` ARE EDITABLE.
     Cliter's three-way merge + \`.origin\` reconciliation handles your edits. Do NOT
     create a parallel module to avoid touching the generated file.
`;
  }

  if (c.kind === 'cross-bc') {
    return `
This path is in \`@bridges/\` — cross-BC port / adapter / bridge territory.

  1. Skill 'catalyst-cross-bounded-context-ports' is REQUIRED reading before creating
     a port, adapter, or bridge. The canonical 4-file pattern (port + token + adapter
     + bridge) lives there.

  2. Verify direction: the port lives in the CONSUMER's territory; the adapter lives
     in the SUPPLIER's territory. Do not flip these.
`;
  }

  if (c.kind === 'framework') {
    return `
This path is in \`@aurora/\` — framework / shared infrastructure.

  1. Skill 'catalyst-project-structure' for placement rules (decorators in
     \`@aurora/decorators/\`, modules in \`@aurora/modules/<feature>/\`, etc.).

  2. \`@aurora/\` code is HAND-WRITTEN and OWNED by the project. Edit freely; this is
     not Cliter territory.

  3. If the new code is a guard / interceptor / pipe / decorator, consult
     'catalyst-nestjs-primitives' for the reuse-first gate and dual-context pattern.
`;
  }

  return `
Skill 'catalyst-project-structure' is REQUIRED reading. Verify the chosen folder
matches the layer's responsibility (@api / @app / @aurora / @bridges) and the file
name follows the project's naming convention before retrying the Write.
`;
}
