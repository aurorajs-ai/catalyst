/**
 * TDD spec for `scripts/backlog/prompt.ts` (tasks 4.2/4.3).
 *
 * Runner: `node --import tsx --test scripts/backlog/prompt.test.ts`
 *
 * Covers the worker prompt (`trabajemos <id>` plus the retry's prior `Blocked` comment), the parent's
 * close attempt brief, and the rendering of the shipped worker addendum template.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildParentCloseAttemptPrompt,
  buildWorkerAddendum,
  buildWorkerPrompt,
  isParentCloseAttempt,
  renderRetryBlock,
} from './prompt.js';
import { TASK_STATUS, TIER, type Board, type Task } from './types.js';

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'T-42',
  status: TASK_STATUS.QUEUED,
  tier: 'minor',
  path: 'direct',
  bc: 'o-auth',
  filesToTouch: ['backend/src/@app/o-auth/session.service.ts'],
  assignees: [],
  testCommand: 'pnpm --filter aurora-back test',
  acceptanceCriteria: [],
  definitionOfDone: [],
  dependsOn: [],
  questions: [],
  attempts: 0,
  priority: 1,
  createdAt: 0,
  updatedAt: 0,
  ...overrides,
});

// ── G16: a retry needs the prior failure too ────────────────

describe('buildWorkerPrompt', () => {
  it('is the bare deterministic entry on the first attempt', () => {
    assert.equal(buildWorkerPrompt({ id: 'T-12', questions: [] }), 'trabajemos T-12');
  });

  it('appends the prior Blocked comment on a retry', () => {
    const prompt = buildWorkerPrompt({ id: 'T-12', questions: [] }, {
      blockedComment: 'scope-check-failed: tocó packages/cli/',
    });

    assert.ok(prompt.startsWith('trabajemos T-12'));
    assert.ok(prompt.includes('scope-check-failed: tocó packages/cli/'));
  });

  it('renders the retry through renderRetryBlock, not a second copy of it', () => {
    const retry = { blockedComment: 'motivo previo' };
    assert.ok(buildWorkerPrompt({ id: 'T-12', questions: [] }, retry).includes(renderRetryBlock(retry)));
  });
});

describe('the answered questions in the prompt', () => {
  const questions = [
    { index: 1, body: 'Which columns?\n\nThe report names none.', answers: ['Order ID.', 'And the total.'] },
    { index: 2, body: 'Which currency?', answers: ['EUR.'] },
  ];
  const builders = { buildWorkerPrompt, buildParentCloseAttemptPrompt };

  for (const [name, build] of Object.entries(builders)) {
    it(`${name} carries each question whole, followed by all its answers`, () => {
      const prompt = build({ id: 'T-12', questions });
      assert.match(
        prompt,
        /Q1[^]*Which columns\?\n\nThe report names none\.[^]*Order ID\.[^]*And the total\.[^]*Q2[^]*Which currency\?[^]*EUR\./,
      );
    });

    it(`${name} keeps the prior Blocked comment beside them on a retry`, () => {
      const prompt = build({ id: 'T-12', questions }, { blockedComment: 'motivo previo' });
      assert.match(prompt, /EUR\./);
      assert.match(prompt, /motivo previo/);
    });
  }

  // The guard blocks an open question before the launch, but one can be asked in between.
  it('leaves out a question that has no answer', () => {
    const prompt = buildWorkerPrompt({
      id: 'T-12',
      questions: [{ index: 1, body: 'Which columns?', answers: [] }],
    });
    assert.equal(prompt, 'trabajemos T-12');
  });
});

// ── T-8, last point: the parent's one automated close attempt ────────────────
//
// A Complex parent's own work is the decomposition plus, once every subtask has merged into
// `task/<parentId>`, a FINAL close — see `parent.ts`'s rules 4/5 for the "exactly once" derivation
// that gets it dispatched. `isParentCloseAttempt` re-derives, at LAUNCH time, whether THIS dispatch
// is that close attempt (rather than threading a flag through from the maintenance pass that
// enqueued it): the condition is cheap, pure, and idempotent to recompute, and re-deriving it here
// means a RETRY of the same close attempt (the human release flow, section 10 of the skill) is
// recognised exactly the same way as the first dispatch, with no separate "why was this launched"
// state to keep in sync.

const board = (tasks: Task[]): Board => ({
  tasksById: Object.fromEntries(tasks.map((task) => [task.id, task])),
});

describe('isParentCloseAttempt', () => {
  it('is true for a Complex parent whose children are all Done', () => {
    const parent = baseTask({ id: 'T-10', tier: TIER.COMPLEX });
    const child = baseTask({ id: 'T-11', parentId: 'T-10', status: TASK_STATUS.DONE });
    assert.equal(isParentCloseAttempt(parent, board([parent, child])), true);
  });

  it('is false while any child is still short of Done', () => {
    const parent = baseTask({ id: 'T-10', tier: TIER.COMPLEX });
    const done = baseTask({ id: 'T-11', parentId: 'T-10', status: TASK_STATUS.DONE });
    const inProgress = baseTask({
      id: 'T-12',
      parentId: 'T-10',
      status: TASK_STATUS.IN_PROGRESS,
    });
    assert.equal(isParentCloseAttempt(parent, board([parent, done, inProgress])), false);
  });

  it('is false for a task with no children — it is not a parent at all', () => {
    const task = baseTask({ id: 'T-10', tier: TIER.COMPLEX });
    assert.equal(isParentCloseAttempt(task, board([task])), false);
  });

  it('is false for a non-Complex parent, even with every child Done', () => {
    const parent = baseTask({ id: 'T-10', tier: TIER.MEDIUM });
    const child = baseTask({ id: 'T-11', parentId: 'T-10', status: TASK_STATUS.DONE });
    assert.equal(isParentCloseAttempt(parent, board([parent, child])), false);
  });

  it('is false for a parent carrying no tier at all (an untriaged board entry)', () => {
    const parent = baseTask({ id: 'T-10', tier: undefined });
    const child = baseTask({ id: 'T-11', parentId: 'T-10', status: TASK_STATUS.DONE });
    assert.equal(isParentCloseAttempt(parent, board([parent, child])), false);
  });

  // Defect 11 (2026-09-08): for a three-level tree, a child that is ITSELF a parent can be
  // EFFECTIVELY done (parent.ts's effectiveStatus, recomputed fresh from ITS OWN children) one
  // maintenance pass before its own literal board status is written back — parentIds sorts
  // lexicographically, so a great-parent like 'T-10' is recomputed before a middle parent like
  // 'T-10.1'. The default (no override) still reads the literal field, for a caller with nothing
  // better; a caller that CAN answer "effectively done" must be able to override it.
  it("defaults to a child's literal status, but a caller can override it with an effective check", () => {
    const parent = baseTask({ id: 'T-10', tier: TIER.COMPLEX });
    // A middle parent whose own children are all Done and whose own PR merged is EFFECTIVELY Done,
    // even though its literal board status still reads In Progress this same pass.
    const middle = baseTask({
      id: 'T-10.1',
      parentId: 'T-10',
      tier: TIER.COMPLEX,
      status: TASK_STATUS.IN_PROGRESS,
    });
    const boardState = board([parent, middle]);

    assert.equal(
      isParentCloseAttempt(parent, boardState),
      false,
      'the default literal check must not fabricate a Done it cannot see on the board',
    );
    assert.equal(
      isParentCloseAttempt(parent, boardState, (child) => child.id === 'T-10.1'),
      true,
      'an injected effective-status check must decide instead of the literal field',
    );
  });
});

describe('buildParentCloseAttemptPrompt', () => {
  it('is deterministic — the SAME fixed brief regardless of the task id', () => {
    const promptA = buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] });
    const promptB = buildParentCloseAttemptPrompt({ id: 'T-99', questions: [] }).replaceAll('T-99', 'T-10');
    assert.equal(promptA, promptB);
  });

  it('opens with the deterministic entry the harness Task Gate recognises', () => {
    assert.ok(buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] }).startsWith('trabajemos T-10'));
  });

  it('states plainly this is NOT the task-derived brief — the description below is not the job', () => {
    const prompt = buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] });
    assert.match(prompt, /brief fijo/i);
    assert.match(prompt, /no.*(implementación nueva|new implementation)/i);
  });

  it('names the accumulated diff on the parent branch as what gets reviewed', () => {
    assert.match(buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] }), /task\/T-10/);
  });

  it('instructs ticking tasks.md with evidence, never writing new implementation', () => {
    const prompt = buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] });
    assert.match(prompt, /tasks\.md/);
    assert.match(prompt, /evidencia|evidence/i);
  });

  it('routes any confirmed finding to needs-guidance instead of a self-fix (no new implementation allowed)', () => {
    const prompt = buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] });
    assert.match(prompt, /needs-guidance/);
  });

  it('appends the retry block on a retry, exactly like the standard worker prompt', () => {
    const retry = { blockedComment: 'scope-check-failed: tocó packages/cli/' };
    const prompt = buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] }, retry);
    assert.ok(prompt.includes(renderRetryBlock(retry)));
  });

  it('has no retry block on a first attempt', () => {
    assert.ok(!buildParentCloseAttemptPrompt({ id: 'T-10', questions: [] }).includes('Retry — this attempt continues'));
  });
});

// ── buildWorkerAddendum (L1) ────────────────────────────────────────────────
//
// The worker used to be launched with NO system-prompt file at all: it read `CLAUDE.md`
// through the harness, which says nothing about the dispatcher's wrapper — so it reached for
// `backlog task edit`, was denied, and left every acceptance criterion unticked. The close's AC gate
// then failed the attempt, every time, for a command nobody had told it about.

describe('buildWorkerAddendum', () => {
  const template = [
    '# Dispatched worker',
    '',
    'The dispatcher already set {{TASK_ID}} to `In Progress`; never write the task status.',
    '',
    'Tick with `{{WORKER_EDIT_COMMAND}} --check-ac <N>`, read with `{{WORKER_EDIT_COMMAND}} --view`.',
    '',
    'You work in {{SLOT_PATH}}; {{MAIN_CHECKOUT_PATH}} is not yours.',
  ].join('\n');

  const rendered = (): string =>
    buildWorkerAddendum({
      template,
      taskId: 'T-42',
      mainCheckoutPath: '/Users/carlos/repo',
      slotPath: '/Users/carlos/repo/.claude/worktrees/dispatch-b',
    });

  it('renders the wrapper command bound to this attempt task id', () => {
    assert.ok(
      rendered().includes('/Users/carlos/repo/scripts/backlog/worker-edit.ts T-42 --check-ac <N>'),
    );
  });

  it('substitutes every placeholder — a leftover would reach the worker as literal text', () => {
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(rendered()));
  });

  it('names the task id wherever the template asked for it', () => {
    assert.match(rendered(), /T-42 to `In Progress`/);
  });

  // Measured defect: the worker had no way to
  // know which of the two checkouts it was in, and inferred the wrong one from the task text.
  it('renders the slot it works in and the main checkout it must not touch', () => {
    assert.ok(rendered().includes('/Users/carlos/repo/.claude/worktrees/dispatch-b'));
    assert.ok(rendered().includes('/Users/carlos/repo is not yours'));
  });

  // The whole point of the addendum: the worker must never touch its own status, and the wrapper
  // refuses `--status` anyway. Advertising it would spend turns on a denial.
  it('never mentions --status', () => {
    assert.ok(!rendered().includes('--status'));
  });

  it('refuses a template with an unknown placeholder rather than shipping it verbatim', () => {
    assert.throws(
      () =>
        buildWorkerAddendum({
          template: 'see {{BRANCH_NAME}}',
          taskId: 'T-42',
          mainCheckoutPath: '/repo',
          slotPath: '/repo/.claude/worktrees/dispatch-b',
        }),
      /BRANCH_NAME/,
    );
  });
});

// The REAL template, not a synthetic one: the builder can only refuse placeholders it does not
// know, so everything else about the shipped file — that it renders with no leftover `{{...}}`, and
// that it never advertises a flag the wrapper refuses — is only pinned here.
describe('the shipped worker addendum template', () => {
  const rendered = buildWorkerAddendum({
    template: fs.readFileSync(
      path.join(
        import.meta.dirname,
        '..',
        '..',
        '.claude',
        'skills',
        'catalyst-backlog',
        'worker-addendum.md',
      ),
      'utf8',
    ),
    taskId: 'T-7',
    mainCheckoutPath: '/main/checkout',
    slotPath: '/main/checkout/.claude/worktrees/dispatch-b',
  });

  it('renders with no placeholder left behind', () => {
    assert.ok(!/\{\{/.test(rendered), 'a leftover placeholder reaches the worker as literal text');
  });

  // Prose is the only thing that enforces these two: the close runs no reviewer, and Claude Code runs
  // `Explore` and `Plan` on the worker's own model unless the call names one.
  it('asks for one blind judge on a tier:minor task and for a model in every Agent call', () => {
    assert.match(rendered, /`tier:minor`[^.]*run ONE blind judge/s);
    assert.match(rendered, /Name a `model` in every Agent call/);
    assert.match(rendered, /`Explore` and `Plan`/);
  });

  // The judge has no shell, so a worker told never to run `git` at all could not hand it the diff.
  it('forbids the git commands that write, not the read-only ones the worker is granted', () => {
    assert.ok(!rendered.includes('Never run `git`,'));
    assert.match(rendered, /`git status`/);
  });

  // A failed attempt is committed to the task's branch and restored on the retry, so a plain
  // `git diff` would hide it from the judge.
  it('gives the judge the diff against the base, so a retry shows the previous attempt', () => {
    assert.match(rendered, /`git diff --merge-base origin\/main`/);
    assert.match(rendered, /`origin\/task\/<parent id>`/);
  });

  it('tells the worker what to give the judge for a measurement it has no permission to run', () => {
    assert.match(rendered, /`oxlint`[^.]*not measured/s);
  });

  it('carries the wrapper command bound to this task, and each of its flags', () => {
    for (const flag of ['--check-ac', '--append-notes', '--plan', '--view', '--ask-file']) {
      assert.ok(
        rendered.includes(`/main/checkout/scripts/backlog/worker-edit.ts T-7 ${flag}`),
        `missing ${flag}`,
      );
    }
  });

  // The addendum exists to stop the worker touching its own status. Naming the flag — even to refuse
  // it — puts the string in front of a model that is looking for a way to close its task.
  // `--title`/`--desc` are deliberately EXCLUDED from this list: `--subtask` legitimately accepts
  // them (see the next `it`), so they are no longer a flag the wrapper refuses outright — only a
  // flag it refuses when it rewrites the worker's OWN task, which the addendum's `--subtask`
  // example never does (its `-p`/target is the new subtask, not T-7 itself).
  it('never names a flag the wrapper refuses', () => {
    for (const refused of ['--status', '--acceptance-criteria', '--dod']) {
      assert.ok(!rendered.includes(refused), `the addendum must not advertise ${refused}`);
    }
  });

  // `--subtask` is the headless split's only board write (`catalyst-backlog/SKILL.md` §6): the
  // addendum must both name it and forbid the one thing that would smuggle a real board mutation
  // past guard 1 — passing `--parent` instead of relying on the wrapper's own binding.
  it('documents --subtask and forbids --parent', () => {
    assert.ok(
      rendered.includes(`/main/checkout/scripts/backlog/worker-edit.ts T-7 --subtask`),
      'missing --subtask example',
    );
    assert.match(rendered, /Never pass `--parent`/);
  });

  it('says the dispatcher owns the status and that a human gate ends the run', () => {
    assert.match(rendered, /Never write the task status/);
    assert.match(rendered, /status: needs-guidance/);
  });

  it('names the slot as the working directory and forbids the main checkout', () => {
    // Whitespace-collapsed because the template is hard-wrapped prose.
    const flat = rendered.replace(/\s+/g, ' ');
    assert.ok(flat.includes('/main/checkout/.claude/worktrees/dispatch-b'));
    assert.match(flat, /never read, edit or run anything there/i);
    assert.match(flat, /do not treat its directory as your repository root/i);
  });

  // T-3: measured — a pipe, `&&`, a redirection or a `cd` turns the declared test command into one no
  // rule grants, and the worker's prompt does not name the command itself, so the instruction lives
  // in the addendum's static prose.
  it('tells the worker to run its test command with no pipes, &&, redirections or cd', () => {
    assert.match(rendered, /EXACTLY as written/);
    assert.match(rendered, /no pipes, no `&&`, no redirections, no `cd`/);
  });

  // T-3: measured — the worker read the skills describing `path:sdd` and then
  // implemented directly, skipping the SDD flow entirely: no `openspec/changes/<name>` was ever
  // created. `CLAUDE.md`'s Medium-tier rule ("RECOMMEND SDD and let the user choose") does not
  // resolve headless — there is no user to ask — so the addendum has to say the label decides.
  it('says the path: label is binding and names both branches', () => {
    const flat = rendered.replace(/\s+/g, ' ');
    assert.match(flat, /`path:`.*binding/i);
    assert.match(flat, /path:sdd.*openspec-propose.*openspec-apply-change/i);
    assert.match(flat, /path:direct.*direct path/i);
    assert.match(flat, /needs-guidance/);
  });

  // T-3: the same run edited `backend/src/@app/iam/**` (a security surface) with no
  // `/security-review` pass — the root `CLAUDE.md`'s security gate has no person to trigger it
  // headless either.
  it('requires a /security-review pass before finishing when the diff touches the security surface', () => {
    assert.match(rendered, /\/security-review/);
    assert.match(rendered, /o-auth\//);
    assert.match(rendered, /iam\//);
  });

  // T-6: measured four `--subtask` invocations out of five DENIED by the Bash permission matcher
  // for `--desc $'…\n…'` — `$'` reads to it as a `$` expansion, not a quoted literal. The addendum
  // may still WARN about that quoting in prose (hence no blanket "no $'" assertion) — what it must
  // never do again is MODEL it as the copy-paste example.
  it("never models --desc \$'…' as the copy-paste example, and points to --desc-file instead", () => {
    assert.ok(
      !rendered.includes("--desc $'"),
      'the addendum must not demonstrate the ANSI-C quoting that gets denied',
    );
    assert.match(rendered, /--desc-file/);
  });

  // T-6: the split subtasks of a Complex task's SDD design phase implement an EXISTING OpenSpec
  // change — a subtask labelled path:sdd must run /openspec-apply-change on it, never re-propose it.
  it('says path:sdd on an existing OpenSpec change means /openspec-apply-change, never a second /openspec-propose', () => {
    const flat = rendered.replace(/\s+/g, ' ');
    assert.match(flat, /openspec\/changes\/<name>/);
    assert.match(flat, /openspec-apply-change <name>/);
    assert.match(flat, /never a second `?\/openspec-propose/i);
  });

  // T-25: `CLAUDE.md`'s generated Backlog block orders EVERY reader to reach the board through a
  // channel this worker does not have — the `backlog` CLI since Backlog.md 2.x, its MCP server
  // before — and the worker reads `CLAUDE.md` (the launch passes no `--bare`). The cost is turns
  // burnt on it, or a `needs-guidance` that is none. The generated block itself stays untouched: it
  // is true for the interactive sessions.
  it('cancels the CLAUDE.md Backlog block, naming both channels it must not attempt', () => {
    const flat = rendered.replace(/\s+/g, ' ');
    assert.match(flat, /block that tells every reader to manage tasks with the `backlog` CLI/);
    assert.match(flat, /The CLI is denied in your session/);
    assert.match(flat, /--strict-mcp-config/);
    assert.match(flat, /does not apply to you/i);
  });
});
