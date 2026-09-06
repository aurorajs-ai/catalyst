/**
 * prompt.ts — assembles the local-lane executor's user prompt: the five ordered blocks from
 * design.md's "Executor prompt contract" (task text, precomputed hook outputs, injected skill
 * paths, the delegation contract verbatim, the operating envelope — with the prior `Blocked`
 * comment and reviewer findings appended on a retry), plus the pieces that feed them
 * (`computeHookOutputs`, `matchSkillPaths`, `extractDelegationContract`).
 *
 * Implements `specs/headless-harness-execution/spec.md` — "Executor startup contract". Every
 * function here is pure or takes its side effects injected (`HookRunners`), matching the rest of
 * `scripts/backlog/`'s design (see launch.ts, close.ts): `dispatch.ts` wires the real hook
 * subprocesses and calls these functions from its `buildPrompt` callback for `lane:local` tasks
 * only — a `lane:frontier` task keeps the minimal "trabajemos <id>" entry prompt (spec:
 * "Headless orchestrator entry"), which this module has no part in.
 */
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
 * The representative "prompt" text fed to `inject-prompt-context.ts` for a dispatched task: the
 * task carries no free-text title/description on the `Task` shape the dispatcher reads (see
 * `types.ts`), so the best available signal is its id, its bounded context, and the files it
 * declares — the same three things a human would type into a prompt naming this task and its
 * scope. Exported so `computeHookOutputs`'s expected input is independently testable.
 */
export function buildHookPromptText(task: Task, declaredFiles: readonly string[]): string {
  return [task.id, task.bc ?? '', ...declaredFiles].filter((part) => part.length > 0).join(' ');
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
// `Task` (types.ts) has no structured `acceptanceCriteria`/`dod`/`testCommand` fields — AC and DoD
// only exist today as `backlog task create --ac/--dod` checklist items, rendered mechanically by
// `--plain` as a heading, a dashed underline, and `- [ ] #N <text>` lines (verified against a real
// `backlog task view --plain` capture, see prompt.test.ts). There is no CLI field for a scoped
// test command at all, so `catalyst-backlog`'s convention (SKILL.md field mapping table) is a
// `Test command: <cmd>` line inside the task description — `parseTestCommand` reads that
// convention back out mechanically.

function parseChecklistSection(taskText: string, heading: string): string[] {
  const headingPattern = new RegExp(`^${heading}:\\s*\\n-+\\s*\\n`, 'm');
  const match = headingPattern.exec(taskText);
  if (!match) {
    return [];
  }
  const rest = taskText.slice(match.index + match[0].length);
  const items: string[] = [];
  for (const line of rest.split('\n')) {
    const itemMatch = /^- \[[ xX]\] #\d+ (.+)$/.exec(line);
    if (itemMatch) {
      items.push(itemMatch[1]);
      continue;
    }
    break; // a blank line or any other content ends the section.
  }
  return items;
}

/** Extracts `--ac`-created acceptance criteria from `backlog task view --plain` output. */
export function parseAcceptanceCriteria(taskText: string): string[] {
  return parseChecklistSection(taskText, 'Acceptance Criteria');
}

/** Extracts `--dod`-created Definition of Done items from `backlog task view --plain` output. */
export function parseDefinitionOfDone(taskText: string): string[] {
  return parseChecklistSection(taskText, 'Definition of Done');
}

const TEST_COMMAND_LINE = /^(?:Scoped )?test command:\s*(.+)$/im;

/** Extracts the `catalyst-backlog` convention's "Test command: <cmd>" description line, or
 * `null` when the task's description does not declare one. */
export function parseTestCommand(taskText: string): string | null {
  const match = TEST_COMMAND_LINE.exec(taskText);
  return match ? match[1].trim() : null;
}

const COMMENTS_HEADING = /^Comments:\s*\n-+\s*\n/m;
const COMMENT_ENTRY_HEADING = /^#\d+ - .+\(UTC\)$/m;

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
  const afterLastHeading = section.slice(lastStart).replace(/^#\d+ - .+\(UTC\)\n/, '');
  const body = afterLastHeading.split(/\n\s*\n/)[0]!.trim();
  return body.length > 0 ? body : null;
}

// ── Operating envelope and retry (block 5) ─────────────────────────────────────

export interface OperatingEnvelope {
  allowedFiles: readonly string[];
  forbiddenPaths: readonly string[];
  testCommand: string;
  acceptanceCriteria: readonly string[];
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
    '### Acceptance criteria',
    ...envelope.acceptanceCriteria.map((ac) => `- ${ac}`),
    '',
    '### Definition of Done',
    ...envelope.dod.map((item) => `- ${item}`),
  ];

  if (retry) {
    lines.push('', '## Retry — this attempt continues a prior failed one', '', '### Prior Blocked comment', retry.blockedComment);
    if (retry.reviewerFindings) {
      lines.push('', '### Reviewer findings', retry.reviewerFindings);
    }
  }

  return lines.join('\n');
}

/**
 * Assembles the executor's user prompt from the five blocks design.md's "Executor prompt
 * contract" mandates, IN ORDER: task text, precomputed hook outputs, injected skill paths, the
 * delegation contract verbatim, and the operating envelope (with a retry's prior `Blocked`
 * comment and reviewer findings appended to that last block). Pure — every input is already
 * resolved by the caller (`dispatch.ts`'s `buildPrompt` callback for `lane:local` tasks).
 */
export function assembleExecutorPrompt(input: AssembleExecutorPromptInput): string {
  const blocks = [
    ['## Task', input.task].join('\n'),
    renderHookOutputsBlock(input.hookOutputs),
    renderSkillPathsBlock(input.skillPaths),
    ['## Delegation contract (verbatim)', input.contract].join('\n'),
    renderEnvelopeBlock(input.envelope, input.retry),
  ];
  return blocks.join('\n\n---\n\n');
}
