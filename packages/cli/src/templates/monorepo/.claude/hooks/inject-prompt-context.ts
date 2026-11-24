#!/usr/bin/env tsx
/**
 * UserPromptSubmit hook — inject prompt-relevant context (business rules,
 * harness rules, and skill pointers).
 *
 * When the user's prompt mentions a known keyword, bounded context, or
 * aggregate name from a catalog, surface the relevant rule files into Claude's
 * context so it can consult them without explicit instruction.
 *
 * Failsafe behavior (NEVER lose injection on a throw; ALWAYS exit 0):
 *   - If an index file does not exist (catalog not bootstrapped on this clone),
 *     that block emits nothing.
 *   - If an index parses but is the WRONG shape (e.g. `byId` missing/null), that
 *     block emits nothing instead of dereferencing `undefined.byId` and crashing.
 *   - If the repo root cannot be located, injection is skipped entirely.
 *   - The whole `main()` body runs inside a try/catch whose handler is exit(0),
 *     so any unexpected throw still leaves the prompt unblocked (stdout is
 *     written once, at the very end, so a throw leaves it empty).
 *   - `isInvokedDirectly()` (below `main()`) resolves this file's real path
 *     against the process entrypoint before running `main()` at all. If that
 *     resolution fails (`realpathSync` throws), the guard returns `false` and
 *     `main()` never runs — losing all three blocks for that one prompt. This
 *     mirrors the twin guard in `generate-skills-index.ts`: a missed injection
 *     is a recoverable degradation (the prompt still goes through, just
 *     unaugmented); an accidental `main()` run from a non-entrypoint import
 *     (e.g. this file's own test suite) is not — it would read real stdin
 *     unexpectedly. The failure-mode asymmetry is deliberate: fail closed on
 *     the guard, not open.
 *
 * Hook contract: reads JSON from stdin (Claude Code provides
 * `{ prompt, cwd, ... }`), writes ONE JSON object to stdout:
 * `{ hookSpecificOutput: { hookEventName, additionalContext, sessionTitle? } }`.
 * `additionalContext` carries the concatenated BR/HR/task/skill blocks (injected
 * before the user prompt); `sessionTitle` is the verified task id, present only
 * when the prompt is the `/task <id>` command AND that task exists on the board.
 * Nothing is written when there is neither context nor a title.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isSkillTriggerIndex, loadCatalogIndex, loadJsonIndex } from '../../scripts/_catalog-runtime/index.ts';
import { findRepoRoot } from '../../scripts/_catalog-runtime/repo-root.ts';
import type { IndexedRule, SkillTrigger } from '../../scripts/_catalog-runtime/types.ts';

interface HookInput {
  prompt?: string;
  cwd?: string;
}

const BR_INDEX_FILE = 'blueprint/business-rules-index.json';
const HR_INDEX_FILE = 'blueprint/harness-rules-index.json';
const SKILL_INDEX_FILE = '.claude/skills-triggers-index.json';
const BACKLOG_CONFIG_FILE = '.backlog/config.yml';

// The task block gets its OWN budget, for the same reason BR/HR/skills each have one: one
// truncated task must never crowd out the other three blocks (design.md — Hook extension).
const MAX_TASK_BLOCK_CHARS = 4000;
// `backlog task view` shells out to a real CLI; a short timeout turns a hung or missing binary
// into a fail-open `null` instead of hanging the prompt (design.md — Hook extension).
const TASK_VIEW_TIMEOUT_MS = 2000;

const MAX_RULES_INJECTED = 3;
const MAX_BODY_CHARS_PER_RULE = 4000;
// Harness rules get their OWN budget so they never compete with BR for the 3 BR
// slots. HR are constraints (not memory), so they are surfaced as a separate
// labeled block below the BR block.
const MAX_HR_RULES_INJECTED = 3;
// Skills get their OWN budget too, for the same reason. Low ON PURPOSE (D5):
// this block fights UNDER-triggering, not noise — a single matched term is
// enough (`score > 0`), and the cost of one extra pointer line is a line of
// text, never the skill body. Curate `metadata.triggers`, not this constant.
const MAX_SKILL_POINTERS = 3;

function readStdinSync(): string {
  try {
    return readFileSync(0, 'utf-8');
  } catch {
    return '';
  }
}

/**
 * Returns the subset of `keywords` that match `promptLower` — the ONE
 * definition of "what counts as a match", shared by `scoreKeywords` (the
 * score) and `buildSkillPointersBlock` (the matched-terms label). Before this,
 * the block reimplemented this same predicate inline to build its label,
 * which could silently drift from the scoring rule it was labeling.
 * Terms shorter than 4 characters are noise and never match.
 */
function matchedKeywords(keywords: string[], promptLower: string): string[] {
  const matches: string[] = [];
  for (const kw of keywords) {
    const kwLower = kw.toLowerCase();
    if (kwLower.length < 4) continue; // skip noise
    if (promptLower.includes(kwLower)) matches.push(kw);
  }
  return matches;
}

/**
 * Scores how many of `keywords` appear in `promptLower` — the primitive both
 * `scoreRule` (BR/HR) and the skill scorer share. Semantics UNCHANGED from the
 * pre-extraction inline loop (pinned by the BR/HR non-regression test): +3 per
 * matching term, terms shorter than 4 characters are noise and contribute 0.
 * Derived from `matchedKeywords` so scoring and labeling can never disagree.
 */
export function scoreKeywords(keywords: string[], promptLower: string): number {
  return matchedKeywords(keywords, promptLower).length * 3;
}

function scoreRule(rule: IndexedRule, promptLower: string): number {
  let score = 0;
  // Aggregate name match (strong signal)
  for (const agg of rule.aggregates) {
    const aggName = agg.split('/').pop() ?? agg;
    if (promptLower.includes(aggName.toLowerCase())) score += 10;
  }
  // Bounded context name match (medium signal)
  for (const bc of rule.bounded_contexts) {
    if (promptLower.includes(bc.toLowerCase())) score += 5;
  }
  // Keyword match (weakest signal — keywords can be common words)
  score += scoreKeywords(rule.keywords, promptLower);
  // Rule ID explicit mention
  if (promptLower.includes(rule.id.toLowerCase())) score += 50;
  return score;
}

/**
 * Scores an indexed skill: vocabulary terms via the shared primitive, plus a
 * strong +50 signal when the prompt mentions the skill's own name literally —
 * the same asymmetry as `scoreRule`'s rule-id bonus (D5).
 */
function scoreSkill(skill: SkillTrigger, promptLower: string): number {
  let score = scoreKeywords(skill.triggers, promptLower);
  if (promptLower.includes(skill.name.toLowerCase())) score += 50;
  return score;
}

/**
 * Exported for reuse by `business-rules-injector.ts` (the PreToolUse hook that
 * injects the rules governing an edited file): it needs the SAME "locate the
 * `## <ruleId> —` section" logic, to then extract just the `### Enunciado`
 * paragraph from within it. The returned section is still truncated at
 * `MAX_BODY_CHARS_PER_RULE` like every other caller — consumers must tolerate
 * a missing or truncated `### Enunciado` heading. Exporting is the only
 * change here — behavior is unchanged.
 */
export function loadRuleBody(repoRoot: string, filePath: string, ruleId: string): string | null {
  try {
    const abs = resolve(repoRoot, filePath);
    const content = readFileSync(abs, 'utf-8');
    // Locate the section starting at "## <ruleId> —" until the next "## " or EOF
    const headingPattern = new RegExp(`^##\\s+${ruleId}\\s+—`, 'm');
    const match = content.match(headingPattern);
    if (!match || match.index === undefined) return null;
    const start = match.index;
    const rest = content.slice(start + 1);
    const nextHeadingIdx = rest.search(/^##\s/m);
    const end = nextHeadingIdx === -1 ? content.length : start + 1 + nextHeadingIdx;
    let section = content.slice(start, end).trimEnd();
    if (section.length > MAX_BODY_CHARS_PER_RULE) {
      section = section.slice(0, MAX_BODY_CHARS_PER_RULE) + '\n\n... (truncated)';
    }
    return section;
  } catch {
    return null;
  }
}

function main(): void {
  try {
    runInjection();
  } catch {
    // Any unexpected throw must not lose the prompt. Nothing has been written
    // yet (stdout is emitted once, at the end); we simply exit cleanly.
    process.exit(0);
  }
}

/**
 * Run main() ONLY when this file is the process entrypoint (the real
 * UserPromptSubmit invocation), NOT when it is imported by the unit test.
 * Without this guard, importing the module to test the exported block
 * builders would also execute `main()` — same pattern as
 * `generate-skills-index.ts`'s `isInvokedDirectly`.
 */
function isInvokedDirectly(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isInvokedDirectly()) main();

function runInjection(): void {
  const raw = readStdinSync();
  if (!raw.trim()) return;
  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    return;
  }
  const prompt = input.prompt ?? '';
  if (!prompt.trim()) return;

  // Resolve the TRUE repo root by walking up. `findRepoRoot` throws when not
  // found; degrade that to "skip injection" rather than crash. (Replaces this
  // hook's former drifted copy of findRepoRoot.)
  let repoRoot: string;
  try {
    repoRoot = findRepoRoot(input.cwd ?? process.cwd());
  } catch {
    return;
  }

  // Missing-index signal (NON-blocking, once-per-prompt): when the HR index file
  // is genuinely ABSENT (existence check, NOT content — a present-but-empty index
  // is fine), surface a single stderr notice so the otherwise-silent degradation
  // (no HR injection, no HR content enforcement) becomes visible. This NEVER
  // changes the exit code and NEVER blocks the prompt. The per-tool-call hooks
  // (architecture-checkpoint, content-guard) stay silent to avoid per-Write spam;
  // this once-per-prompt hook is the sole emitter.
  if (!existsSync(resolve(repoRoot, HR_INDEX_FILE))) {
    process.stderr.write(
      'HR index missing — run `pnpm hr:generate` to activate harness rules\n',
    );
  }

  const promptLower = prompt.toLowerCase();

  // BR block first — its bytes are PRESERVED exactly (the regression baseline).
  // `null` means "BR produced nothing" (index missing, malformed, or no matching
  // rules), which is the case today since the BR catalog is empty.
  const blocks: string[] = [];
  const businessRulesOutput = buildBusinessRulesBlock(repoRoot, promptLower);
  if (businessRulesOutput !== null) blocks.push(businessRulesOutput);

  // HR block second — a SEPARATE labeled block with CONSTRAINT framing. Degrades
  // to `null` (writes nothing) when the HR index is absent/malformed/irrelevant,
  // so the combined stdout stays byte-identical to the BR-only baseline.
  const harnessRulesOutput = buildHarnessRulesBlock(repoRoot, promptLower);
  if (harnessRulesOutput !== null) blocks.push(harnessRulesOutput);

  // Task block third, BEFORE the skill block (design.md — Hook extension: "the block is emitted
  // before the skill block, which the existing spec pins as last"). States the fact only — the
  // intent judgment (work it vs ask about it) stays with the orchestrator's Task Gate.
  // The verified task id doubles as the session title, but only under the `/task <id>` command.
  const taskOutput = buildTaskBlock(resolveBoardRoot(repoRoot), promptLower);
  if (taskOutput !== null) blocks.push(taskOutput.block);

  // Skills block fourth and LAST (spec: "The skill block is emitted last"). No
  // missing-index stderr notice here (unlike HR, D7): an absent skill index is
  // the expected state on a fresh clone before the first SessionStart, not a
  // degraded enforcement posture worth flagging.
  const skillPointersOutput = buildSkillPointersBlock(repoRoot, promptLower);
  if (skillPointersOutput !== null) blocks.push(skillPointersOutput);

  const output = buildHookOutput(blocks.join(''), isTaskCommand(prompt) ? (taskOutput?.taskId ?? null) : null);
  if (output !== null) process.stdout.write(output);
}

/** Whether the prompt is the `/task <id>` command; the id itself is verified by `buildTaskBlock`. */
export function isTaskCommand(prompt: string): boolean {
  return /^\/task\s+\S/i.test(prompt.trim());
}

/**
 * Serializes the hook's single stdout payload. Plain text and JSON cannot share stdout, so the
 * context travels in `additionalContext`. `null` (write nothing) when there is neither context
 * nor a title — the empty-stdout behavior of a prompt that matches nothing.
 */
export function buildHookOutput(context: string, sessionTitle: string | null): string | null {
  if (context === '' && sessionTitle === null) return null;
  const hookSpecificOutput: Record<string, string> = {
    hookEventName: 'UserPromptSubmit',
    additionalContext: context,
  };
  if (sessionTitle !== null) hookSpecificOutput.sessionTitle = sessionTitle;
  return JSON.stringify({ hookSpecificOutput });
}

/**
 * Builds the Business Rules block exactly as before (byte-for-byte), returning
 * the full stdout payload (`lines.join('\n') + '\n'`) or `null` when nothing
 * should be emitted. The BR scoring/selection/injection logic is UNCHANGED.
 *
 * `loadCatalogIndex` is the shared HOOK failsafe loader: deep structural guard,
 * never throws/exits, returns `null` when the index is absent, corrupt, or
 * malformed (e.g. `byId` missing/null). This is the guard the old inline
 * `JSON.parse(...) as CatalogIndex` lacked, which crashed on
 * `Object.values(undefined)` when an index parsed but had no `byId`.
 */
export function buildBusinessRulesBlock(repoRoot: string, promptLower: string): string | null {
  const index = loadCatalogIndex(repoRoot, BR_INDEX_FILE);
  if (index === null) return null;

  const scored: Array<{ rule: IndexedRule; score: number }> = [];
  for (const rule of Object.values(index.byId)) {
    if (rule.state === 'derogated') continue;
    const score = scoreRule(rule, promptLower);
    if (score > 0) scored.push({ rule, score });
  }
  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, MAX_RULES_INJECTED);

  const lines: string[] = [];
  lines.push('---');
  lines.push('# Business rules potencialmente relevantes para este prompt');
  lines.push('');
  lines.push(
    `Detectadas ${scored.length} reglas activas/propuestas con relación al prompt; mostrando las ${top.length} más relevantes. El catálogo completo vive en \`blueprint/<bc>/business-rules/<aggregate>.md\`.`,
  );
  lines.push('');
  for (const { rule } of top) {
    const body = loadRuleBody(repoRoot, rule.filePath, rule.id);
    if (body) {
      lines.push(body);
      lines.push('');
    } else {
      lines.push(`## ${rule.id} — ${rule.title}`);
      lines.push(
        `(state: ${rule.state}, severity: ${rule.severity}, file: ${rule.filePath})`,
      );
      lines.push('');
    }
  }
  lines.push('---');
  lines.push(
    'Recordatorio: las reglas anteriores son **memoria + detector**, no enforcement. El código sigue siendo la verdad ejecutable. Si el cambio toca alguna de estas reglas, declara las acciones en `proposal.md` (sección "Business rules affected") y ejecuta `/business-rules:promote` tras `/openspec-archive-change`.',
  );

  return lines.join('\n') + '\n';
}

/**
 * Builds the Harness Rules block: a SEPARATE labeled block framed as
 * CONSTRAINTS (the HR govern what you are about to touch), distinct from BR's
 * "memory not enforcement" footer. Reuses the same keyword scorer, but with its
 * OWN budget (`MAX_HR_RULES_INJECTED`). Only `state === 'active'` rules. Returns
 * `null` (nothing emitted) when the HR index is absent/corrupt/malformed or no
 * rule scores > 0 — preserving the BR-only baseline.
 */
export function buildHarnessRulesBlock(repoRoot: string, promptLower: string): string | null {
  const index = loadCatalogIndex(repoRoot, HR_INDEX_FILE);
  if (index === null) return null;

  const scored: Array<{ rule: IndexedRule; score: number }> = [];
  for (const rule of Object.values(index.byId)) {
    if (rule.state !== 'active') continue;
    const score = scoreRule(rule, promptLower);
    if (score > 0) scored.push({ rule, score });
  }
  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, MAX_HR_RULES_INJECTED);

  const lines: string[] = [];
  lines.push('---');
  lines.push('# Harness rules que gobiernan este trabajo — constraints arquitectónicos, no solo memoria');
  lines.push('');
  lines.push(
    `Detectadas ${scored.length} harness rules activas relacionadas con el prompt; mostrando las ${top.length} más relevantes. Estas NO son memoria opcional: son CONSTRAINTS arquitectónicos que gobiernan lo que vas a tocar. El catálogo vive en \`blueprint/harness-rules/<topic>.md\` (índice: \`blueprint/harness-rules-index.json\`).`,
  );
  lines.push('');
  for (const { rule } of top) {
    const body = loadRuleBody(repoRoot, rule.filePath, rule.id);
    if (body) {
      lines.push(body);
      lines.push('');
    } else {
      lines.push(`## ${rule.id} — ${rule.title}`);
      lines.push(
        `(state: ${rule.state}, severity: ${rule.severity}, paths: ${rule.paths.join(', ')}, file: ${rule.filePath})`,
      );
      lines.push('');
    }
  }
  lines.push('---');
  lines.push(
    'Antes de tocar código gobernado por estas reglas: COMPLY por defecto. Si tu approach VIOLA una HR `blocking`, PARA — la opción es derogar la regla (decisión arquitectónica deliberada en su propio change), crear una excepción justificada, o demostrar que no hay conflicto. Las harness rules no se cristalizan por-change como las business rules: son constraints estables.',
  );

  return lines.join('\n') + '\n';
}

/**
 * Reads `task_prefix` from `.backlog/config.yml`. A minimal regex extraction rather than a full
 * YAML parser — matching this repo's `scripts/` convention of parsing simple config/CLI text
 * with a handful of targeted regexes (`scripts/backlog/dispatch.ts`'s board loader does the
 * same for `backlog task list/view --plain` output). Returns `null` when the file is missing,
 * unreadable, or the key is absent; the caller treats that as "no prefix to match against".
 */
function readTaskPrefix(repoRoot: string): string | null {
  try {
    const raw = readFileSync(resolve(repoRoot, BACKLOG_CONFIG_FILE), 'utf-8');
    const match = raw.match(/^\s*task_prefix:\s*["']?([A-Za-z0-9]+)["']?\s*$/m);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

/**
 * Injectable so `buildTaskBlock` unit-tests without a real `backlog` CLI or a real board — the
 * test harness passes a mock; only the real hook invocation uses `runBacklogTaskView` below.
 */
export type TaskViewRunner = (id: string, repoRoot: string) => string;

/**
 * The real runner: `backlog task view <id> --plain`, scoped to the repo root via `BACKLOG_CWD`
 * (design.md — Hook extension). A non-zero exit or a timeout both throw, which `buildTaskBlock`
 * treats identically as "no task" and fails open — the CLI-failure and timeout paths share one
 * code path by construction, not by coincidence.
 */
function runBacklogTaskView(id: string, repoRoot: string): string {
  return execFileSync('backlog', ['task', 'view', id, '--plain'], {
    cwd: repoRoot,
    env: { ...process.env, BACKLOG_CWD: repoRoot },
    timeout: TASK_VIEW_TIMEOUT_MS,
    encoding: 'utf-8',
  });
}

/**
 * Where the BOARD lives, which is not always where this hook runs. `.backlog/` exists only in the
 * main checkout: a dispatched worker runs inside a worktree slot whose own copy holds no tasks, so
 * deriving the board root from the cwd found no `task_prefix` and injected no task block at all.
 * `dispatch.ts` passes `BACKLOG_CWD` for exactly this, the same way it points every `backlog` CLI
 * invocation it makes at the main checkout.
 */
export function resolveBoardRoot(repoRoot: string, env: NodeJS.ProcessEnv = process.env): string {
  return env.BACKLOG_CWD?.trim() || repoRoot;
}

/**
 * Whether this invocation belongs to a dispatched headless run (`dispatch.ts` sets the sentinel on
 * every worker and every hook it drives). It decides only what the task block's footer SAYS: a
 * headless worker has no Task Gate to walk, and no business writing its own status.
 */
export function isDispatchedRun(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.BACKLOG_DISPATCH_ACTIVE === '1';
}

/** The task block plus the verified id it was built for (also used as the session title). */
export interface TaskBlockResult {
  block: string;
  taskId: string;
}

/**
 * Builds the third labeled block: the task the prompt names, verified against the real board.
 * Implements `specs/backlog-task-lifecycle/spec.md` — "Entrada-de-prompt gate" (the MECHANICAL
 * half only: match, verify, attach; the intent judgment — work it vs ask about it — stays with
 * the orchestrator's Task Gate). Returns the block together with the verified `taskId`, so the
 * caller never re-derives the id. Fails open (`null`) on every path: no `task_prefix` to read, no
 * match in the prompt, the task absent, or a CLI failure/timeout.
 */
export function buildTaskBlock(
  boardRoot: string,
  promptLower: string,
  viewTask: TaskViewRunner = runBacklogTaskView,
  dispatched: boolean = isDispatchedRun(),
): TaskBlockResult | null {
  const prefix = readTaskPrefix(boardRoot);
  if (!prefix) return null;

  // The dotted suffix of a subtask id (`T-3.1`) is part of the id: matching `\bT-\d+\b` alone
  // would attach the PARENT's task to a prompt that named the child.
  const match = promptLower.match(new RegExp(`\\b${prefix}-\\d+(?:\\.\\d+)*\\b`, 'i'));
  if (!match) return null;
  const taskId = match[0].toUpperCase();

  let taskText: string;
  try {
    taskText = viewTask(taskId, boardRoot);
  } catch {
    return null;
  }
  if (!taskText.trim()) return null;

  let body = taskText.trim();
  if (body.length > MAX_TASK_BLOCK_CHARS) {
    body = body.slice(0, MAX_TASK_BLOCK_CHARS) + '\n\n... (truncated)';
  }

  const lines: string[] = [];
  lines.push('---');
  lines.push(`# El prompt nombra la tarea ${taskId}`);
  lines.push('');
  lines.push(body);
  lines.push('---');
  lines.push(
    dispatched
      ? `Hecho verificado: ${taskId} existe en el tablero. Ejecución despachada: el dispatcher ya puso la tarea In Progress; no cambies su estado.`
      : `Hecho verificado: ${taskId} existe en el tablero. Si el prompt expresa intención de trabajarla (no solo una pregunta), sigue la Task Gate (ZEROTH gate) del CLAUDE.md raíz.`,
  );

  return { block: lines.join('\n') + '\n', taskId };
}

/**
 * Builds the Skills block: a FOURTH and LAST labeled block (spec: "The skill
 * block is emitted last") that injects only PATHS + matched terms, never a
 * skill's body (D6) — a `SKILL.md` is orders of magnitude larger than a rule
 * section, so the failure mode this block exists to fix (under-triggering,
 * per the proposal's motivating incident) would flip into a context tax if it
 * injected content instead of a pointer.
 *
 * Fail-open (D7): returns `null` — nothing emitted — when the index is
 * absent, corrupt, structurally invalid, or no skill scores above zero. No
 * stderr notice on a missing index (unlike HR): an absent skill index is the
 * expected state on a fresh clone before the first SessionStart run, not a
 * degraded enforcement posture.
 */
export function buildSkillPointersBlock(repoRoot: string, promptLower: string): string | null {
  const index = loadJsonIndex(repoRoot, SKILL_INDEX_FILE, isSkillTriggerIndex);
  if (index === null) return null;

  const scored: Array<{ skill: SkillTrigger; score: number; matched: string[] }> = [];
  for (const skill of index.skills) {
    const matched = matchedKeywords(skill.triggers, promptLower);
    const score = scoreSkill(skill, promptLower);
    if (score > 0) scored.push({ skill, score, matched });
  }
  if (scored.length === 0) return null;

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, MAX_SKILL_POINTERS);

  const lines: string[] = [];
  lines.push('---');
  lines.push('# Skills relevantes para este prompt — léelas ANTES de responder');
  lines.push('');
  for (const { skill, matched } of top) {
    const matchedLabel = matched.length > 0 ? matched.join(', ') : `mención literal de "${skill.name}"`;
    lines.push(`- \`${skill.path}\` — ${matchedLabel}`);
  }
  lines.push('---');
  lines.push(
    'Esto es un PUNTERO, no el contenido. Abre el fichero antes de responder sobre estos temas.',
  );

  return lines.join('\n') + '\n';
}
