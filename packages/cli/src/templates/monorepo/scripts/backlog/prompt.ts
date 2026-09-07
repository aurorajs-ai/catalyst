/**
 * prompt.ts — assembles the local-lane executor's user prompt: the six ordered blocks from
 * design.md's "Executor prompt contract" (task text, the working directory block, precomputed
 * hook outputs, injected skill paths, the delegation contract verbatim, the operating envelope —
 * with the prior `Blocked` comment and reviewer findings appended on a retry), plus the pieces that
 * feed them
 * (`computeHookOutputs`, `matchSkillPaths`, `extractDelegationContract`).
 *
 * Implements `specs/headless-harness-execution/spec.md` — "Executor startup contract". Every
 * function here is pure or takes its side effects injected (`HookRunners`), matching the rest of
 * `scripts/backlog/`'s design (see launch.ts, close.ts): `dispatch.ts` wires the real hook
 * subprocesses and calls these functions from its `buildPrompt` callback for `lane:local` tasks
 * only — a `lane:frontier` task keeps the minimal "trabajemos <id>" entry prompt (spec:
 * "Headless orchestrator entry"), which this module has no part in.
 */
import {
  ACCEPTANCE_CRITERIA_HEADING,
  DEFINITION_OF_DONE_HEADING,
  parseChecklistItems,
} from './task-view.js';
import { workerEditCommand } from './worker-edit.js';
import type { Task } from './types.js';

// ── Hook precompute (Phase 1 spike 1.3's confirmed approach) ──────────────────

export interface HookOutputs {
  /** `inject-prompt-context.ts`'s combined stdout for the task's derived prompt text, or `null`
   * when the hook emitted nothing (no matching BR/HR/skill). */
  promptContext: string | null;
  /** One entry per declared file whose `business-rules-injector.ts` output was non-blank. */
  fileRules: Array<{ filePath: string; context: string }>;
}

/**
 * The two hook scripts driven here take side effects only through this interface — real
 * subprocess spawning (`tsx .claude/hooks/inject-prompt-context.ts` etc. with synthetic stdin, per
 * Phase 1 spike 1.3) is `dispatch.ts`'s job, so this module unit-tests without a real filesystem
 * or child process. `cwd` is intentionally NOT a parameter here: each runner already knows which
 * directory to run the hook against (the dispatcher binds it when it builds the real runners for
 * a specific dispatched attempt), matching this module's `(runners, task, declaredFiles)` shape.
 */
export interface HookRunners {
  /** Deletes `.claude/.cache/br-injected.json` — Phase 1 spike 1.3's finding: without this, a
   * rule injected for a previous task on this slot silently fails to surface again. */
  resetInjectorCache: () => void;
  /** Drives `inject-prompt-context.ts` with synthetic stdin `{ prompt, cwd }`; returns its raw
   * stdout (may be empty). */
  runInjectPromptContext: (prompt: string) => string;
  /** Drives `business-rules-injector.ts` with the PreToolUse envelope
   * `{ tool_name: 'Edit', tool_input: { file_path }, cwd }` for one declared file; returns the
   * parsed `additionalContext` string (may be empty). */
  runBusinessRulesInjector: (filePath: string) => string;
}

/**
 * The representative "prompt" text fed to `inject-prompt-context.ts` for a dispatched task: its
 * bounded context and the files it declares. That is the whole signal the hook needs — it resolves
 * the BR, HR and skill blocks by BC and by file path, which is the only reason this text exists.
 *
 * The `title` the `Task` shape carries is deliberately left OUT. It is prose written for a human
 * reader, it matches no rule catalog and no skill trigger by design, and adding it would only feed
 * the matcher words that resolve nothing. Block 1 of the executor envelope already gives the worker
 * the whole task view, title included, in the format the close reads back.
 *
 * The task ID is deliberately NOT in it. It used to lead the string, and the hook matched its own
 * `task_prefix` against it and injected a whole task block — the same task text the executor
 * prompt's block 1 already carries verbatim, in the format the close reads. The worker got its task
 * twice, and the second copy came with the interactive Task Gate framing it has no business walking.
 * The frontier lane still gets that block, and should: there the hook runs against the REAL prompt
 * (`trabajemos <id>`), which is the case the block was built for.
 *
 * Exported so `computeHookOutputs`'s expected input is independently testable.
 */
export function buildHookPromptText(task: Task, declaredFiles: readonly string[]): string {
  return [task.bc ?? '', ...declaredFiles].filter((part) => part.length > 0).join(' ');
}

/**
 * Computes the executor prompt's block 2: resets the injector cache FIRST (so a rule injected for
 * a previous attempt on this slot cannot suppress itself for this one), then drives
 * `inject-prompt-context.ts` once against the task's derived prompt text and
 * `business-rules-injector.ts` once per declared file, dropping blank results.
 */
export function computeHookOutputs(runners: HookRunners, task: Task, declaredFiles: readonly string[]): HookOutputs {
  runners.resetInjectorCache();

  const rawPromptContext = runners.runInjectPromptContext(buildHookPromptText(task, declaredFiles));
  const promptContext = rawPromptContext.trim().length > 0 ? rawPromptContext : null;

  const fileRules = declaredFiles
    .map((filePath) => ({ filePath, context: runners.runBusinessRulesInjector(filePath) }))
    .filter((entry) => entry.context.trim().length > 0);

  return { promptContext, fileRules };
}

// ── Skill path matching (block 3) ──────────────────────────────────────────────

export interface SkillTriggerLike {
  name: string;
  path: string;
  triggers: string[];
}

export interface SkillTriggerIndexLike {
  skills: SkillTriggerLike[];
}

/**
 * Matches `.claude/skills-triggers-index.json` entries against the task's declared files, the
 * same substring-of-a-trigger predicate `inject-prompt-context.ts` uses against prompt text (see
 * its `matchedKeywords`) — here the "text" being scanned is the declared file paths themselves,
 * since a dispatched task has no free-text prompt of its own. Case-insensitive; returns each
 * matched skill's path at most once, sorted for a deterministic prompt.
 */
export function matchSkillPaths(declaredFiles: readonly string[], triggersIndex: SkillTriggerIndexLike): string[] {
  const haystack = declaredFiles.join(' ').toLowerCase();
  const matched = new Set<string>();
  for (const skill of triggersIndex.skills) {
    const hit = skill.triggers.some((trigger) => haystack.includes(trigger.toLowerCase()));
    if (hit) {
      matched.add(skill.path);
    }
  }
  return [...matched].sort();
}

// ── Delegation contract extraction (block 4) ───────────────────────────────────

const CONTRACT_SECTION_HEADING = /^## 3\. Injectable contract blocks.*$/m;

/**
 * Extracts the fenced code block under `catalyst-delegation/SKILL.md`'s
 * "## 3. Injectable contract blocks (copy verbatim into the prompt)" heading — the two mandatory
 * blocks (`skill_resolution`/`status` reporting fields, plus the escalation protocol) every
 * code-touching delegation must carry, per that skill's own contract. Reads the heading and fence
 * mechanically so the executor prompt can never drift from the maintained source of truth in the
 * skill file.
 */
export function extractDelegationContract(skillMdText: string): string {
  const headingMatch = CONTRACT_SECTION_HEADING.exec(skillMdText);
  if (!headingMatch) {
    throw new Error('extractDelegationContract: section 3 ("Injectable contract blocks") heading not found');
  }
  const afterHeading = skillMdText.slice(headingMatch.index + headingMatch[0].length);
  const fenceMatch = /```[^\n]*\n([\s\S]*?)```/.exec(afterHeading);
  if (!fenceMatch) {
    throw new Error('extractDelegationContract: no fenced code block found under section 3');
  }
  return fenceMatch[1].replace(/\n$/, '');
}

// ── Envelope extraction from `backlog task view --plain` text ─────────────────
//
// `Task` (types.ts) has no structured `acceptanceCriteria`/`dod` fields — both only exist today as
// `backlog task create --ac/--dod` checklist items. The `--plain` checklist format itself is owned
// by `task-view.ts` (one parser for one format, `parseTestCommand` included); the two readers below
// just drop the checked state, which an executor prompt has no use for.

/** Extracts `--ac`-created acceptance criteria from `backlog task view --plain` output. */
export function parseAcceptanceCriteria(taskText: string): string[] {
  return parseChecklistItems(taskText, ACCEPTANCE_CRITERIA_HEADING).map((item) => item.text);
}

/**
 * The same criteria WITH their `#N`, for the operating envelope. The reviewer only needs the texts
 * (it judges, it does not tick); the executor needs the index, because that is the argument
 * `backlog task edit --check-ac` takes.
 */
export function parseIndexedAcceptanceCriteria(taskText: string): { index: number; text: string }[] {
  return parseChecklistItems(taskText, ACCEPTANCE_CRITERIA_HEADING).map((item) => ({ index: item.index, text: item.text }));
}

/** Extracts `--dod`-created Definition of Done items from `backlog task view --plain` output. */
export function parseDefinitionOfDone(taskText: string): string[] {
  return parseChecklistItems(taskText, DEFINITION_OF_DONE_HEADING).map((item) => item.text);
}

const COMMENTS_HEADING = /^Comments:\s*\n-+\s*\n/m;
const COMMENT_ENTRY_HEADING = /^#\d+ - .+\(UTC\)$/m;
/** Any other `--plain` section heading (`Implementation Notes:` + its dashed underline). */
const NEXT_SECTION_HEADING = /\n[A-Z][^\n:]*:\n-{5,}\n/;

/**
 * Extracts the most recent comment's body from `backlog task view --plain` output's "Comments:"
 * section — the retry path's source for "the prior `Blocked` comment" (design.md's Executor
 * prompt contract, block 5). `null` when the task has no comments yet.
 */
export function parseLastComment(taskText: string): string | null {
  const headingMatch = COMMENTS_HEADING.exec(taskText);
  if (!headingMatch) {
    return null;
  }
  const section = taskText.slice(headingMatch.index + headingMatch[0].length);
  const entryStarts = [...section.matchAll(new RegExp(COMMENT_ENTRY_HEADING, 'gm'))].map((m) => m.index);
  if (entryStarts.length === 0) {
    return null;
  }
  const lastStart = entryStarts[entryStarts.length - 1]!;
  // The body runs to the NEXT comment heading, not to the first blank line: a `Blocked` comment is
  // routinely several paragraphs (cause, then a bulleted list, then what to do), and cutting at the
  // blank line handed the retry prompt only its first sentence.
  const afterHeading = section.slice(lastStart).replace(/^#\d+ - .+\(UTC\)\n/, '');
  const nextSection = NEXT_SECTION_HEADING.exec(afterHeading);
  const body = (nextSection ? afterHeading.slice(0, nextSection.index) : afterHeading).trim();
  return body.length > 0 ? body : null;
}

// ── Operating envelope and retry (block 5) ─────────────────────────────────────

export interface OperatingEnvelope {
  allowedFiles: readonly string[];
  forbiddenPaths: readonly string[];
  testCommand: string;
  /** The worker's own task id: the `backlog` grant, and every command below, are scoped to it. */
  taskId: string;
  /**
   * The one board-write command the launch granted (`worker-edit.ts`'s `workerEditCommand`),
   * already bound to this task id. Passed in rather than composed here so the string the prompt
   * prints and the string the permission rule was built from are the same one — a drift between
   * them is a command the worker is told to run and then denied.
   */
  editCommand: string;
  /**
   * Rendered WITH the `#N` the CLI prints, because that number is the argument `--check-ac` takes.
   * Texts alone left the worker to guess an index, and a wrong guess ticks someone else's criterion.
   */
  acceptanceCriteria: readonly { index: number; text: string }[];
  dod: readonly string[];
}

/** Present only on a retry: the prior `Blocked` comment and the close's reviewer findings, so the
 * worker does not repeat the same mistake in fresh context (design.md decision (k)). */
export interface RetryContext {
  blockedComment: string;
  reviewerFindings?: string;
}

export interface AssembleExecutorPromptInput {
  /** Block 1 — `backlog task view <id> --plain`'s output, verbatim. */
  task: string;
  /** The worktree slot this attempt runs in — the worker's cwd, and the root every path resolves against. */
  slotPath: string;
  /** The dispatcher's own checkout: the tree the worker must never read, edit or run anything in. */
  mainCheckoutPath: string;
  /** Block 2. */
  hookOutputs: HookOutputs;
  /** Block 3 — exact `SKILL.md` paths matched by `matchSkillPaths`. */
  skillPaths: readonly string[];
  /** Block 4 — `extractDelegationContract`'s output, verbatim. */
  contract: string;
  /** Block 5. */
  envelope: OperatingEnvelope;
  /** Appended to block 5 on a retry only. */
  retry?: RetryContext;
}

/**
 * Which of the two checkouts the worker is in, named rather than left to inference.
 *
 * Measured defect (AU-5, 2026-09-07): the executor's FIRST `Edit` targeted the MAIN checkout's copy
 * of the file it had to change, not its slot's. It had read the repository root off the `File:` line
 * of the task block — which names the board file, and the board lives in the main checkout — and
 * nothing in the prompt said otherwise. `Edit(./**)` denied it (the cwd is the slot), so the attempt
 * spent turns being refused a path it was never told about; a `python3 -c` in the same run, granted
 * by a click-approval the lane did not intend to load, DID write there.
 *
 * A permission rule is the barrier; this is the instruction that stops the worker walking into it.
 */
function renderWorkingDirectoryBlock(slotPath: string, mainCheckoutPath: string): string {
  return [
    '## Working directory',
    '',
    `Your working directory is \`${slotPath}\` — every path in this task is relative to it.`,
    `The main checkout \`${mainCheckoutPath}\` is NOT yours: never read, edit or run anything there.`,
    'The board file path shown in the task block lives in the main checkout; do not treat its',
    'directory as your repository root.',
  ].join('\n');
}

function renderHookOutputsBlock(hookOutputs: HookOutputs): string {
  const lines: string[] = ['## Precomputed hook context'];
  lines.push('', '### Prompt-relevant business rules, harness rules, and skills');
  lines.push(hookOutputs.promptContext ?? '(none)');
  lines.push('', '### Business rules governing declared files');
  if (hookOutputs.fileRules.length === 0) {
    lines.push('(none)');
  } else {
    for (const rule of hookOutputs.fileRules) {
      lines.push(`- ${rule.filePath}:`, rule.context);
    }
  }
  return lines.join('\n');
}

function renderSkillPathsBlock(skillPaths: readonly string[]): string {
  const lines: string[] = ['## Skills to load before work'];
  if (skillPaths.length === 0) {
    lines.push('(none)');
  } else {
    for (const path of skillPaths) {
      lines.push(`- ${path}`);
    }
  }
  return lines.join('\n');
}

/**
 * How to tick a criterion, and why it is not optional. Nothing in the prompt used to say ANY of
 * this, while the close's pre-PR gate fails the attempt on the first unchecked criterion — so the
 * lane was one instruction short of a run that could ever pass.
 *
 * The command is the dispatcher's `worker-edit.ts` wrapper, not the `backlog` CLI: a permission
 * rule matches a PREFIX, so `Bash(backlog task edit <id> --notes:*)` still admitted a trailing
 * `--status Done`. The wrapper validates the whole argv, which is why it — and not the flag order —
 * is what a refusal comes from.
 */
function renderTickingInstructions(envelope: OperatingEnvelope): string[] {
  return [
    '### Ticking your acceptance criteria (REQUIRED before you finish)',
    '',
    `- Tick each criterion as you produce the evidence for it: \`${envelope.editCommand} --check-ac <N>\`,`,
    '  with the `#N` shown above.',
    `- Record the evidence with \`${envelope.editCommand} --append-notes "<what proves it>"\` (or`,
    '  `--notes` to replace them wholesale). A tick with no evidence behind it is a claim, not a result.',
    `- Read your own task back with \`${envelope.editCommand} --view\`. That is the only read you are`,
    '  granted: the `backlog` CLI itself is not.',
    '- That wrapper is your ONLY channel to the board, and it reads the whole command line: only',
    '  `--check-ac`, `--notes`, `--append-notes` and `--plan`, each at most once. Anything else — `-s`,',
    '  `--status`, `--ac`, `--acceptance-criteria`, `--title`, `--desc`, a repeated flag, a second task',
    '  id — exits 2 without writing, wherever in the command line it appears.',
    '- Your own status and your own criteria are not yours to change: the close re-reads both and fails',
    '  the attempt if either moved.',
    '- Leaving any criterion unchecked BLOCKS the attempt at the close, however good the code is.',
  ];
}

function renderEnvelopeBlock(envelope: OperatingEnvelope, retry: RetryContext | undefined): string {
  const lines: string[] = [
    '## Operating envelope',
    '',
    '### Allowed files',
    ...(envelope.allowedFiles.length > 0 ? envelope.allowedFiles.map((file) => `- ${file}`) : ['(none declared)']),
    '',
    '### Forbidden paths',
    ...(envelope.forbiddenPaths.length > 0 ? envelope.forbiddenPaths.map((forbiddenPath) => `- ${forbiddenPath}`) : ['(none)']),
    '',
    '### Scoped test command',
    envelope.testCommand,
    '',
    // AU-3: measured — a worker piped this command through `grep`/`tail` to trim ts-jest noise and
    // was DENIED. `Bash(<test command>:*)` grants only the declared command; Claude Code evaluates
    // each segment of a compound line separately, so the piped/appended segments carry no
    // permission of their own — and filtering the output buys nothing anyway, because the close
    // runs this SAME bare command again afterwards.
    'Run the declared test command EXACTLY as written — no pipes, no `&&`, no redirections, no `cd`.',
    'Claude Code evaluates each segment of a compound line separately and the extra segments have no',
    'permission; the close runs the same command afterwards, so filtering its output buys nothing.',
    '',
    '### Acceptance criteria',
    ...envelope.acceptanceCriteria.map((ac) => `- #${ac.index} ${ac.text}`),
    '',
    ...renderTickingInstructions(envelope),
    '',
    '### Definition of Done',
    ...envelope.dod.map((item) => `- ${item}`),
  ];

  if (retry) {
    lines.push('', renderRetryBlock(retry));
  }

  return lines.join('\n');
}

/**
 * The prior attempt's `Blocked` comment and reviewer findings, as a prompt block. Exported because
 * BOTH lanes need it: the local lane appends it to the assembled envelope, and the frontier lane —
 * whose prompt is just `trabajemos <id>` — appends it to that. Without it a frontier retry started
 * in fresh context with no idea why the previous attempt was blocked, and reliably repeated it.
 */
export function renderRetryBlock(retry: RetryContext): string {
  const lines = ['## Retry — this attempt continues a prior failed one', '', '### Prior Blocked comment', retry.blockedComment];
  if (retry.reviewerFindings) {
    lines.push('', '### Reviewer findings', retry.reviewerFindings);
  }
  return lines.join('\n');
}

/**
 * The frontier lane's whole user prompt: the same deterministic `trabajemos <id>` entry an
 * interactive session uses (spec: "Headless orchestrator entry"), plus the retry block when this is
 * not the first attempt. The orchestrator reads the task itself through the harness, so it needs no
 * envelope — but nothing in the board tells it that a PREVIOUS attempt failed or why, and a retry
 * that starts in fresh context without that reliably reproduces the failure it is retrying.
 */
export function buildFrontierPrompt(taskId: string, retry?: RetryContext): string {
  const entry = `trabajemos ${taskId}`;
  return retry ? [entry, '', '---', '', renderRetryBlock(retry)].join('\n') : entry;
}

// ── The frontier lane's system-prompt addendum ────────────────────────────────

export interface BuildFrontierAddendumInput {
  /** `.claude/skills/catalyst-backlog/frontier-worker-addendum.md`, verbatim. */
  template: string;
  taskId: string;
  /** Where the granted wrapper lives — the MAIN checkout's copy, never the slot's. */
  mainCheckoutPath: string;
  /** The worktree slot this attempt runs in: the worker's cwd, and the only tree it may change. */
  slotPath: string;
}

/** The only placeholders the template may use; anything else is a typo the worker would read raw. */
const FRONTIER_ADDENDUM_PLACEHOLDER = /\{\{([A-Z_]+)\}\}/g;

/**
 * Renders the frontier worker's system-prompt addendum: the short list of facts a DISPATCHED run
 * adds to what `CLAUDE.md` already says, with the per-launch parts (the task id and the wrapper
 * command bound to it) filled in.
 *
 * It exists because the frontier lane was launched with no system-prompt file at all. `CLAUDE.md`
 * describes an interactive session — it knows nothing about `worker-edit.ts` — so the worker reached
 * for `backlog task edit`, was denied, and finished with every acceptance criterion unticked; the
 * close's AC gate then failed the attempt for a command nobody had told it about.
 *
 * The static file is the TEMPLATE (a skill file people can read and edit); the dynamic halves are
 * rendered here, per attempt, and written into the attempt directory. Pure — the caller reads the
 * template and writes the result.
 */
export function buildFrontierAddendum(input: BuildFrontierAddendumInput): string {
  const values: Record<string, string> = {
    TASK_ID: input.taskId,
    WORKER_EDIT_COMMAND: workerEditCommand(input.mainCheckoutPath, input.taskId),
    SLOT_PATH: input.slotPath,
    MAIN_CHECKOUT_PATH: input.mainCheckoutPath,
  };
  return input.template.replace(FRONTIER_ADDENDUM_PLACEHOLDER, (_match, name: string) => {
    const value = values[name];
    if (value === undefined) {
      // Left in place it would reach the worker as literal `{{...}}` text — a system prompt that
      // reads as a broken template is a system prompt nobody follows.
      throw new Error(`buildFrontierAddendum: unknown placeholder {{${name}}} in the addendum template`);
    }
    return value;
  });
}

/**
 * Assembles the executor's user prompt from the six blocks design.md's "Executor prompt
 * contract" mandates, IN ORDER: task text, precomputed hook outputs, injected skill paths, the
 * delegation contract verbatim, and the operating envelope (with a retry's prior `Blocked`
 * comment and reviewer findings appended to that last block). Pure — every input is already
 * resolved by the caller (`dispatch.ts`'s `buildPrompt` callback for `lane:local` tasks).
 *
 * The working directory is named immediately AFTER the task, because that is where the wrong answer
 * came from: the task text carries the board file's path in the main checkout, and a worker that
 * reads it as its repository root edits the wrong tree (see `renderWorkingDirectoryBlock`).
 */
export function assembleExecutorPrompt(input: AssembleExecutorPromptInput): string {
  const blocks = [
    ['## Task', input.task].join('\n'),
    renderWorkingDirectoryBlock(input.slotPath, input.mainCheckoutPath),
    renderHookOutputsBlock(input.hookOutputs),
    renderSkillPathsBlock(input.skillPaths),
    ['## Delegation contract (verbatim)', input.contract].join('\n'),
    renderEnvelopeBlock(input.envelope, input.retry),
  ];
  return blocks.join('\n\n---\n\n');
}
