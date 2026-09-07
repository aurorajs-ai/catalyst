/**
 * TDD spec for the close runners `scripts/backlog/dispatch.ts` wires (G3).
 *
 * Runner: `node --import tsx --test scripts/backlog/dispatch.test.ts`
 *
 * `dispatch.ts` is otherwise the wiring file its own header describes — every decision lives in the
 * pure modules it composes, tested there. What IS tested here is the one invariant that only exists
 * at the wiring level: the runners must resolve their working directory to the task's WORKTREE
 * SLOT, and must fail the step when no slot holds the task rather than falling back to the main
 * checkout. That fallback made every runner operate on the developer's own working tree — a
 * `git add -A` + WIP commit over work in progress, a scope diff of somebody else's changes, and a
 * `gh pr create` off whatever branch happened to be checked out.
 *
 * The slot lookup and the command runner are injected, so this suite spawns nothing.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  buildCloseRunners,
  buildHookRunners,
  findSlotPathForTask,
  loadBoard,
  parseReleaseSlotArg,
  realGh,
  realGit,
  releaseSlotByName,
} from './dispatch.js';
import { type SingleFlightResult } from './entry.js';
import { EXECUTION_PATH, LANE, TASK_STATUS, TIER, type DispatchLock, type SlotRegistry, type Task } from './types.js';

/**
 * H9: a hard-coded path to the developer's REAL checkout. `saveWork` resolved its slot by reading
 * that checkout's `slots.json` and then shelled out to a real `git` — so on a machine where the
 * dispatcher had ever run, the suite could `git add -A` in a live worktree. Every path this suite
 * uses is a temp directory, and every command runner is injected.
 */
const MAIN_CHECKOUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-main-'));

const task = (overrides: Partial<Task> = {}): Task => ({
  id: 'AU-1',
  status: TASK_STATUS.IN_PROGRESS,
  title: 'A task',
  tier: TIER.MINOR,
  lane: LANE.LOCAL,
  path: EXECUTION_PATH.DIRECT,
  filesToTouch: ['scripts/backlog/dispatch.ts'],
  testCommand: 'pnpm test:backlog',
  acceptanceCriteria: [],
  definitionOfDone: [],
  dependsOn: [],
  attempts: 1,
  priority: 0,
  createdAt: 0,
  ...overrides,
});

/**
 * The board text the injected `viewTask` returns — it must MATCH the fixture task above, since the
 * close's integrity gate compares the view against the launch snapshot (status, checklists, title,
 * declared files and test command). A view that drifts from the snapshot short-circuits every step
 * this suite is actually about.
 */
const boardView = (status = 'In Progress'): string =>
  [
    'Task AU-1 - A task',
    '',
    `Status: ${status}`,
    '',
    'Files to touch: scripts/backlog/dispatch.ts',
    'Test command: pnpm test:backlog',
    '',
  ].join('\n');

interface RunCall {
  command: string;
  args: string[];
  cwd: string;
}

function runnersWithoutSlot(recorded: RunCall[]) {
  return buildCloseRunners({
    mainCheckoutPath: MAIN_CHECKOUT,
    repoRoot: MAIN_CHECKOUT,
    task: task(),
    attempt: 1,
    branch: 'task/AU-1',
    reviewerModel: 'sonnet',
    reviewerTimeoutMs: 15 * 60_000,
    requestDrain: () => {},
    tasksById: {},
    boardComplete: true,
    slotPathFor: () => null,
    run: (command, args, options) => {
      recorded.push({ command, args, cwd: options.cwd });
      return '';
    },
    runCapturing: (command, args, cwd) => {
      recorded.push({ command, args, cwd });
      return { status: 0, output: '' };
    },
    // The board reads are injected too, so the runners that only touch the board can be driven here
    // instead of being left out of the sweep below. `In Progress` with the same (empty) checklists
    // the fixture task carries is what the integrity gate expects, so it passes rather than
    // short-circuiting the steps this suite is about.
    viewTask: () => boardView(),
  });
}

describe('findSlotPathForTask', () => {
  function checkoutWithRegistry(registry: SlotRegistry | null): string {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-checkout-'));
    if (registry) {
      fs.mkdirSync(path.join(root, '.backlog', '.dispatch'), { recursive: true });
      fs.writeFileSync(path.join(root, '.backlog', '.dispatch', 'slots.json'), JSON.stringify(registry));
    }
    return root;
  }

  it('returns the slot path recorded for the task', () => {
    const root = checkoutWithRegistry({
      slots: [{ name: 'dispatch-a', path: '/slots/a', lane: LANE.LOCAL, taskId: 'AU-1', pid: 1, lockfileHash: null }],
    });
    assert.equal(findSlotPathForTask(root, 'AU-1'), '/slots/a');
  });

  it('returns null — never the main checkout — when the registry holds no slot for the task', () => {
    const root = checkoutWithRegistry({
      slots: [{ name: 'dispatch-a', path: '/slots/a', lane: null, taskId: null, pid: null, lockfileHash: null }],
    });
    assert.equal(findSlotPathForTask(root, 'AU-1'), null);
  });

  it('returns null — never the main checkout — when slots.json does not exist yet', () => {
    assert.equal(findSlotPathForTask(checkoutWithRegistry(null), 'AU-1'), null);
  });
});

describe('buildCloseRunners — no slot holds the task', () => {
  for (const step of ['scopeCheck', 'formatLintTest', 'reviewer', 'openPr'] as const) {
    it(`fails ${step} instead of running it against the main checkout`, () => {
      const recorded: RunCall[] = [];
      const result = runnersWithoutSlot(recorded)[step]();

      assert.equal(result.ok, false, `${step} must not report success with no slot`);
      assert.match(result.question ?? '', /slot/i, 'the block comment must say why');
      assert.deepEqual(recorded, [], `${step} must run no command at all`);
    });
  }

  // J15: the four steps above are the ones that shell out to the slot, but the claim in this
  // suite's header is about EVERY runner. `boardCheck`, `acCheck` and `recomputeParent` read the
  // board rather than the slot, and were simply never called here — so "across every runner" was
  // asserted over a subset. With `viewTask` injected they run for real and are covered.
  it('never runs a command whose cwd is the main checkout, across every runner', () => {
    const recorded: RunCall[] = [];
    const runners = runnersWithoutSlot(recorded);

    runners.boardCheck();
    runners.scopeCheck();
    runners.formatLintTest();
    runners.reviewer();
    runners.acCheck();
    runners.openPr();
    runners.recomputeParent();
    const saved = runners.saveWork();

    assert.equal(saved.pushSucceeded, false, 'there is no work to save, and saving would commit the main checkout');
    assert.deepEqual(
      recorded.filter((call) => call.cwd === MAIN_CHECKOUT),
      [],
    );
  });

  // The PR title comes off the board too. `openPr` fails on the missing slot before it gets there,
  // which is the point: no board read can put the dispatcher back in the main checkout.
  it('reads the board through the injected view, never by spawning backlog itself', () => {
    const views: string[] = [];
    const runners = buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task(),
      attempt: 1,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete: true,
      slotPathFor: () => null,
      run: () => '',
      runCapturing: () => ({ status: 0, output: '' }),
      viewTask: (taskId) => {
        views.push(taskId);
        return boardView();
      },
    });

    assert.deepEqual(runners.boardCheck(), { ok: true });
    assert.deepEqual(views, ['AU-1']);
  });

  // J5(c): the integrity gate is what stands between a self-promoted task and its PR.
  it('fails boardCheck when the board no longer says In Progress', () => {
    const runners = buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task(),
      attempt: 1,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete: true,
      slotPathFor: () => null,
      run: () => '',
      runCapturing: () => ({ status: 0, output: '' }),
      viewTask: () => boardView('Done'),
    });

    const result = runners.boardCheck();
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'status-changed-by-worker');
  });
});

// H5/H9: `saveWork` is the one runner that used to build its own collaborators instead of taking
// the injected ones. Both properties are asserted through the SAME injected runner, so a revert to
// `realGit(mainCheckoutPath)` records nothing and fails here rather than running git for real.
describe('buildCloseRunners — saving work', () => {
  function runnersWithSlot(slotPath: string, recorded: RunCall[], run?: (call: RunCall) => void) {
    return buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task(),
      attempt: 1,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete: true,
      slotPathFor: () => slotPath,
      run: (command, args, options) => {
        const call = { command, args, cwd: options.cwd };
        recorded.push(call);
        run?.(call);
        return '';
      },
      runCapturing: () => ({ status: 0, output: '' }),
    });
  }

  it('commits and pushes through the INJECTED runner, inside the slot', () => {
    const recorded: RunCall[] = [];
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));

    const result = runnersWithSlot(slotPath, recorded).saveWork();

    assert.equal(result.pushSucceeded, true);
    assert.deepEqual(
      recorded.map((call) => [call.command, call.args[0]]),
      [
        ['git', 'add'],
        ['git', 'commit'],
        ['git', 'push'],
      ],
      'saveWork must run every git command through the injected runner, never its own execFileSync',
    );
    assert.deepEqual(new Set(recorded.map((call) => call.cwd)), new Set([slotPath]));
  });

  // H5: the hooks a commit would run are files in the SLOT's working tree — the very tree the
  // worker has been writing in. `--no-verify` is what keeps the dispatcher from executing them.
  it('commits with --no-verify, so a worker-authored hook never runs as the dispatcher', () => {
    const recorded: RunCall[] = [];
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));

    runnersWithSlot(slotPath, recorded).saveWork();

    const commit = recorded.find((call) => call.args[0] === 'commit');
    assert.ok(commit?.args.includes('--no-verify'), 'the WIP auto-save commit must bypass the slot hooks');
  });

  // H5: the green path commits in the slot too, so it carries the same flag. The `gh` call is made
  // to throw so the assertion stops at the commit — nothing notifies, nothing shells out further.
  it('opens the PR with a --no-verify commit, for the same reason', () => {
    const recorded: RunCall[] = [];
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));

    const result = runnersWithSlot(slotPath, recorded, (call) => {
      if (call.command === 'gh') {
        throw new Error('gh: not reached in this test');
      }
    }).openPr();

    assert.equal(result.ok, false, 'the injected gh failure is what stops this test short');
    const commit = recorded.find((call) => call.args[0] === 'commit');
    assert.ok(commit?.args.includes('--no-verify'), 'the attempt commit must bypass the slot hooks');
  });

  it('reports a failed push instead of throwing out of the close', () => {
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));
    const result = runnersWithSlot(slotPath, [], (call) => {
      if (call.args[0] === 'push') {
        throw new Error('failed to push some refs');
      }
    }).saveWork();

    assert.equal(result.pushSucceeded, false);
  });
});

describe('buildCloseRunners — a slot holds the task', () => {
  it('runs the scope check inside the slot, never in the main checkout', () => {
    const recorded: RunCall[] = [];
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));
    const runners = buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task(),
      attempt: 1,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete: true,
      slotPathFor: () => slotPath,
      run: (command, args, options) => {
        recorded.push({ command, args, cwd: options.cwd });
        return '';
      },
      runCapturing: () => ({ status: 0, output: '' }),
    });

    assert.deepEqual(runners.scopeCheck(), { ok: true });
    assert.ok(recorded.length > 0);
    assert.deepEqual(new Set(recorded.map((call) => call.cwd)), new Set([slotPath]));
  });
});

// P5 (round 9): the maintenance sweep already refuses to derive a parent from half a board
// (`boardComplete`), because a derivation over some of the children produces a confident wrong
// answer — a parent moved to `Done` while an unread child is still running. The CLOSE derives the
// same parent from the same kind of read, and `reloadTasks` was dropping the `complete` flag the
// re-read came with, so the close derived from a partial board with nothing to stop it.
describe('buildCloseRunners — recomputeParent and a partially read board', () => {
  function runnersWithBoardComplete(boardComplete: boolean, views: string[]) {
    return buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task({ parentId: 'AU-0' }),
      attempt: 1,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete,
      slotPathFor: () => null,
      run: () => '',
      runCapturing: () => ({ status: 0, output: '' }),
      viewTask: (taskId) => {
        views.push(taskId);
        return boardView();
      },
    });
  }

  // The child's status is re-read from the board before the derivation, so an untouched `viewTask`
  // is the observable proof the step never started.
  it('skips the derivation entirely when the post-sweep board read was incomplete', () => {
    const views: string[] = [];
    runnersWithBoardComplete(false, views).recomputeParent();
    assert.deepEqual(views, [], 'a partial board must not be derived from at all');
  });

  it('derives as usual when the board read was complete', () => {
    const views: string[] = [];
    runnersWithBoardComplete(true, views).recomputeParent();
    assert.deepEqual(views, ['AU-1'], 'the child status must be re-read before deriving the parent');
  });
});

// K3: `openPr` went straight to `pr create`, which on a retry hit "a pull request for branch …
// already exists" and failed the close — with the code pushed and a usable PR already open. It now
// asks first, and only creates when there is nothing to reuse.
describe('buildCloseRunners — openPr and the PR already on the branch', () => {
  function openPrWith(recorded: RunCall[], gh: (args: string[]) => string) {
    const slotPath = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-slot-'));
    return buildCloseRunners({
      mainCheckoutPath: MAIN_CHECKOUT,
      repoRoot: MAIN_CHECKOUT,
      task: task(),
      attempt: 2,
      branch: 'task/AU-1',
      reviewerModel: 'sonnet',
      reviewerTimeoutMs: 15 * 60_000,
      requestDrain: () => {},
      tasksById: {},
      boardComplete: true,
      slotPathFor: () => slotPath,
      run: (command, args, options) => {
        recorded.push({ command, args, cwd: options.cwd });
        return command === 'gh' ? gh(args) : '';
      },
      runCapturing: () => ({ status: 0, output: '' }),
      viewTask: () => boardView(),
      // Otherwise the success path pops a real macOS notification for every run of this suite.
      runOsascript: () => {},
    }).openPr();
  }

  it('reuses the open PR instead of failing on a duplicate create', () => {
    const recorded: RunCall[] = [];
    const result = openPrWith(recorded, (args) => {
      assert.deepEqual(args, ['pr', 'view', 'task/AU-1', '--json', 'url,state']);
      return JSON.stringify({ url: 'https://github.com/o/r/pull/7', state: 'OPEN' });
    });

    assert.deepEqual(result, { ok: true, compareUrl: 'https://github.com/o/r/pull/7' });
    assert.ok(
      !recorded.some((call) => call.command === 'gh' && call.args[1] === 'create'),
      'a branch that already has an open PR must not be asked to create a second one',
    );
  });

  it('creates the PR when gh reports none on the branch', () => {
    const recorded: RunCall[] = [];
    const result = openPrWith(recorded, (args) => {
      if (args[1] === 'view') {
        throw new Error('no pull requests found for branch "task/AU-1"');
      }
      return 'https://github.com/o/r/pull/8\n';
    });

    assert.deepEqual(result, { ok: true, compareUrl: 'https://github.com/o/r/pull/8' });
    const created = recorded.find((call) => call.command === 'gh' && call.args[1] === 'create');
    assert.ok(created, 'with no PR to reuse, the close must create one');
  });
});

// ── N3: the board load reports whether what it returned is the WHOLE board ────────────────────

describe('loadBoard', () => {
  const listOutput = 'AU-1 - Queued - first\nAU-2 - Queued - second\n';
  const view = (id: string): string => `## ${id} — a task\nStatus: Queued\nCreated: 2026-09-06\n`;

  it('reports a complete board when the list and every view succeeded', () => {
    const result = loadBoard({ list: () => listOutput, view, attempts: () => 0 });

    assert.equal(result.complete, true);
    assert.deepEqual(
      result.tasks.map((task) => task.id),
      ['AU-1', 'AU-2'],
    );
  });

  // The pre-N3 shape returned a bare `[]` here, which the maintenance sweep then read as "every
  // task was deleted" and cancelled every live worker on.
  it('reports an INCOMPLETE, empty board when the list itself failed', () => {
    const result = loadBoard({
      list: () => {
        throw new Error('backlog exited 1');
      },
      view,
      attempts: () => 0,
    });

    assert.deepEqual(result, { tasks: [], complete: false });
  });

  it('reports incomplete when one view threw, keeping the tasks it could read', () => {
    const result = loadBoard({
      list: () => listOutput,
      view: (id) => {
        if (id === 'AU-2') {
          throw new Error('backlog task view exited 1');
        }
        return view(id);
      },
      attempts: () => 0,
    });

    assert.equal(result.complete, false);
    assert.deepEqual(
      result.tasks.map((task) => task.id),
      ['AU-1'],
    );
  });
});

// ── N5: `--release-slot` is the documented way back into the pool ─────────────────────────────

describe('parseReleaseSlotArg', () => {
  it('returns null for an ordinary pass, which takes no flags at all', () => {
    assert.equal(parseReleaseSlotArg([]), null);
  });

  it('reads the slot name after the flag', () => {
    assert.deepEqual(parseReleaseSlotArg(['--release-slot', 'dispatch-1']), { slot: 'dispatch-1', force: false });
  });

  it('reads --force alongside it — the override for a slot the guard refuses', () => {
    assert.deepEqual(parseReleaseSlotArg(['--release-slot', 'dispatch-1', '--force']), {
      slot: 'dispatch-1',
      force: true,
    });
  });

  // Releasing "whatever came next" is how a rescue turns into a second incident: the value is
  // required, and a flag is not a slot name.
  it('refuses a missing or flag-shaped value rather than releasing something unnamed', () => {
    assert.throws(() => parseReleaseSlotArg(['--release-slot']), /needs a slot name/);
    assert.throws(() => parseReleaseSlotArg(['--release-slot', '--verbose']), /needs a slot name/);
  });
});

// P3 (round 9): the flag is documented as the rescue for a slot held for push recovery, but it
// released ANY named slot unconditionally — including one with a live worker in it. A person typing
// the wrong slot name (or the right one a pass had already recovered) detached the worktree under a
// running `claude`, dropped its lock, and handed the directory to the next dispatch: the work is
// gone and the close, if it survives at all, opens a PR off someone else's branch.
describe('releaseSlotByName — the guard over a live slot', () => {
  const heldSlot = (overrides: Partial<SlotRegistry['slots'][number]> = {}) => ({
    name: 'dispatch-a',
    path: '/slots/a',
    lane: LANE.LOCAL,
    taskId: 'AU-1',
    pid: 4242,
    lockfileHash: null,
    ...overrides,
  });

  const lockFor = (pid: number): DispatchLock => ({
    taskId: 'AU-1',
    slot: 'dispatch-a',
    pid,
    startedAt: '2026-09-06T09:00:00.000Z',
    heartbeatAt: '2026-09-06T09:00:00.000Z',
    lane: LANE.LOCAL,
    attempt: 1,
    branch: 'task/AU-1',
  });

  function depsWith(
    slot: SlotRegistry['slots'][number],
    lock: DispatchLock | null,
    alive: boolean,
    passRunningPid: number | null = null,
  ) {
    const actions: string[] = [];
    // Recorded apart from `actions`, whose exact contents the release assertions below compare: the
    // single-flight lifecycle brackets every one of them.
    const singleFlight: string[] = [];
    return {
      actions,
      singleFlight,
      deps: {
        readSlots: () => ({ slots: [slot] }),
        readLock: () => lock,
        isPidAlive: () => alive,
        now: Date.parse('2026-09-06T09:01:00.000Z'),
        ttlMs: 10 * 60_000,
        detach: (slotPath: string) => actions.push(`detach ${slotPath}`),
        removeLock: (taskId: string) => actions.push(`removeLock ${taskId}`),
        updateSlots: () => actions.push('updateSlots'),
        log: () => {},
        acquireSingleFlight: (): SingleFlightResult => {
          singleFlight.push('acquire');
          return passRunningPid === null ? { kind: 'acquired' } : { kind: 'already-running', pid: passRunningPid };
        },
        releaseSingleFlight: () => singleFlight.push('release'),
      },
    };
  }

  it('refuses a slot whose worker is alive and its lock inside the TTL, touching nothing', () => {
    const { actions, deps } = depsWith(heldSlot(), lockFor(4242), true);

    const outcome = releaseSlotByName('dispatch-a', false, deps);

    assert.equal(outcome.kind, 'refused');
    assert.match(outcome.reason ?? '', /AU-1/, 'the refusal must name what the slot is holding');
    assert.deepEqual(actions, [], 'a refusal must not detach, unlock or rewrite the registry');
  });

  it('releases a slot flagged heldForRecovery — the case the flag exists for', () => {
    const { actions, deps } = depsWith(heldSlot({ heldForRecovery: true }), lockFor(4242), true);

    assert.equal(releaseSlotByName('dispatch-a', false, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
  });

  it('releases a slot whose lock names a dead pid — nothing is running in there', () => {
    const { actions, deps } = depsWith(heldSlot(), lockFor(4242), false);

    assert.equal(releaseSlotByName('dispatch-a', false, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
  });

  it('releases a slot with no lock at all — an orphan binding, not a live worker', () => {
    const { actions, deps } = depsWith(heldSlot(), null, true);

    assert.equal(releaseSlotByName('dispatch-a', false, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
  });

  it('releases a slot whose heartbeat expired even with a live pid', () => {
    const { actions, deps } = depsWith(heldSlot(), lockFor(4242), true);
    deps.now = Date.parse('2026-09-06T09:30:00.000Z');

    assert.equal(releaseSlotByName('dispatch-a', false, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
  });

  it('--force overrides the guard — the person looked and decided', () => {
    const { actions, deps } = depsWith(heldSlot(), lockFor(4242), true);

    assert.equal(releaseSlotByName('dispatch-a', true, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
  });

  // R6 (round 10): the rescue read `slots.json`, decided, and detached the worktree with nothing
  // serializing it against a reconciler pass. A pass that acquired this very slot between the read
  // and the detach lost its worktree under a starting worker. The rescue now takes the same
  // single-flight lock the pass's selection runs under, so the two cannot interleave.
  it('refuses while a reconciler pass holds the single-flight lock, touching nothing', () => {
    const { actions, singleFlight, deps } = depsWith(heldSlot({ heldForRecovery: true }), null, false, 9191);

    const outcome = releaseSlotByName('dispatch-a', false, deps);

    assert.equal(outcome.kind, 'refused');
    assert.match(outcome.reason ?? '', /9191/, 'the refusal must name the pass that is running');
    assert.deepEqual(actions, [], 'a refusal must not detach, unlock or rewrite the registry');
    assert.deepEqual(singleFlight, ['acquire'], 'a lock it never took must not be released');
  });

  it('--force releases even while a pass is running — the person looked and decided', () => {
    const { actions, singleFlight, deps } = depsWith(heldSlot({ heldForRecovery: true }), null, false, 9191);

    assert.equal(releaseSlotByName('dispatch-a', true, deps).kind, 'released');
    assert.deepEqual(actions, ['detach /slots/a', 'removeLock AU-1', 'updateSlots']);
    // And the running pass keeps its lock: `--force` releases the SLOT, not the single-flight lock
    // this call never took. Removing it would let a third pass start alongside the live one.
    assert.deepEqual(singleFlight, ['acquire'], 'a lock it never took must not be released');
  });

  it('releases the single-flight lock it took, on both the released and the refused path', () => {
    const released = depsWith(heldSlot({ heldForRecovery: true }), null, false);
    releaseSlotByName('dispatch-a', false, released.deps);
    assert.deepEqual(released.singleFlight, ['acquire', 'release']);

    const refused = depsWith(heldSlot(), lockFor(4242), true);
    releaseSlotByName('dispatch-a', false, refused.deps);
    assert.deepEqual(refused.singleFlight, ['acquire', 'release']);
  });

  it('refuses a name no slot carries rather than reporting a release that never happened', () => {
    const { actions, deps } = depsWith(heldSlot(), null, false);

    const outcome = releaseSlotByName('dispatch-z', true, deps);

    assert.equal(outcome.kind, 'refused');
    assert.deepEqual(actions, []);
  });
});

// ── N6: every `gh` call names the repository it is asking about ────────────────────────────────

describe('realGh — isPrMerged', () => {
  it('runs gh pr view in the repo root, so it never asks about whatever cwd it inherited', () => {
    const recorded: RunCall[] = [];
    const merged = realGh('/repo', (command, args, options) => {
      recorded.push({ command, args, cwd: options.cwd });
      return JSON.stringify({ state: 'MERGED', mergedAt: '2026-09-06T10:00:00Z' });
    }).isPrMerged('task/AU-1');

    assert.equal(merged, true);
    assert.deepEqual(recorded, [
      { command: 'gh', args: ['pr', 'view', 'task/AU-1', '--json', 'state,mergedAt'], cwd: '/repo' },
    ]);
  });

  it('fails closed when gh throws — no PR, no auth, no gh binary', () => {
    const merged = realGh('/repo', () => {
      throw new Error('gh: command not found');
    }).isPrMerged('task/AU-1');

    assert.equal(merged, false);
  });
});

// K2: the board commit staged `.backlog` and then ran a BARE commit. Staging only adds; it does
// not narrow what the commit takes, so anything a person already had in the index of the main
// checkout — a half-finished refactor mid `add -p` — rode along inside an unattended machine
// commit. The trailing pathspec is what makes the commit take the board and nothing else.
describe('realGit — the board commit', () => {
  it('commits with a trailing `.backlog` pathspec, so nothing a person had staged rides along', () => {
    const recorded: RunCall[] = [];
    realGit(MAIN_CHECKOUT, {
      run: (command, args, cwd) => recorded.push({ command, args, cwd }),
    }).commitBacklogChanges('chore(backlog): reconcile');

    assert.deepEqual(recorded, [
      { command: 'git', args: ['add', '.backlog'], cwd: MAIN_CHECKOUT },
      {
        command: 'git',
        args: ['commit', '-m', 'chore(backlog): reconcile', '--no-verify', '--', '.backlog'],
        cwd: MAIN_CHECKOUT,
      },
    ]);
  });
});

// ── L3: the hooks the prompt precompute drives run against the SLOT, but read the BOARD ──────

describe('buildHookRunners — the hook subprocess environment', () => {
  it('passes BACKLOG_CWD so the hook reads the board from the main checkout, not the slot', () => {
    const seen: Array<{ hook: string; cwd: string; env: Record<string, string> }> = [];
    const runners = buildHookRunners('/repo', '/slots/dispatch-a', MAIN_CHECKOUT, (hook, cwd, env) => {
      seen.push({ hook, cwd, env });
      return '';
    });

    runners.runInjectPromptContext('AU-1 o-auth');

    assert.equal(seen.length, 1);
    // The slot has its own `.backlog/` copy and no board; the task block would come back empty (or,
    // worse, from a stale copy) if the hook resolved the board against the cwd it runs in.
    assert.equal(seen[0].cwd, '/slots/dispatch-a');
    assert.equal(seen[0].env.BACKLOG_CWD, MAIN_CHECKOUT);
  });

  // The hook's own headless branch reads this: with it set, the injected task block states the
  // dispatcher already moved the task to In Progress instead of pointing at the Task Gate.
  it('marks the hook run as a dispatched one', () => {
    const seen: Array<Record<string, string>> = [];
    const runners = buildHookRunners('/repo', '/slots/dispatch-a', MAIN_CHECKOUT, (_hook, _cwd, env) => {
      seen.push(env);
      return '';
    });

    runners.runBusinessRulesInjector('backend/src/x.ts');

    assert.equal(seen[0].BACKLOG_DISPATCH_ACTIVE, '1');
  });
});
