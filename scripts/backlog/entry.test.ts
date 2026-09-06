/**
 * TDD spec for `scripts/backlog/entry.ts` (tasks 3.17/3.18).
 *
 * Runner: `node --import tsx --test scripts/backlog/entry.test.ts`
 *
 * Covers `resolveContext` (`BACKLOG_CWD` resolution via an injected `findRepoRoot`),
 * `acquireSingleFlight`/`releaseSingleFlight` (a concurrent second invocation is refused; a stale
 * lock naming a dead PID is replaced), `shouldDispatchFromCallback` (the anti-loop guard:
 * `specs/backlog-task-dispatcher/spec.md` — "Anti-loop guard on status transitions"), and
 * `selectNextTask` (priority then age — "Task selection ordering"). `runOnce`'s wiring order
 * (maintenance → selection → guards → slot → launch → close) is asserted through recording
 * doubles for every injected collaborator, so this suite never touches a real filesystem, git
 * repository, or `claude` process.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  acquireSingleFlight,
  releaseSingleFlight,
  resolveContext,
  runOnce,
  selectNextTask,
  shouldDispatchFromCallback,
  type RunOnceContext,
  type SingleFlightFs,
} from './entry.js';
import type { MaintenanceContext } from './maintenance.js';
import { EXECUTION_PATH, LANE, TASK_STATUS, TIER, type DispatchLock, type SlotRegistry, type Task } from './types.js';

// ── resolveContext ───────────────────────────────────────────────────────────

describe('resolveContext', () => {
  it('resolves the main checkout path via the injected findRepoRoot, from the given cwd', () => {
    const calls: string[] = [];
    const result = resolveContext({
      cwd: '/repo/.claude/worktrees/dispatch-a',
      env: {},
      findRepoRoot: (startDir) => {
        calls.push(startDir);
        return '/repo';
      },
    });
    assert.equal(result.mainCheckoutPath, '/repo');
    assert.deepEqual(calls, ['/repo/.claude/worktrees/dispatch-a']);
  });

  it('prefers an explicit BACKLOG_CWD over findRepoRoot, without even calling it', () => {
    const calls: string[] = [];
    const result = resolveContext({
      cwd: '/repo',
      env: { BACKLOG_CWD: '/tmp/isolated-backlog-project' },
      findRepoRoot: (startDir) => {
        calls.push(startDir);
        return '/repo';
      },
    });
    assert.equal(result.mainCheckoutPath, '/tmp/isolated-backlog-project');
    assert.deepEqual(calls, []);
  });
});

// ── acquireSingleFlight / releaseSingleFlight ─────────────────────────────────

function makeSingleFlightFs(initialPid: number | null): { fs: SingleFlightFs; written: number[]; removed: number } {
  let stored = initialPid;
  const written: number[] = [];
  let removed = 0;
  return {
    fs: {
      readLockPid: () => stored,
      writeLockPid: (pid: number) => {
        stored = pid;
        written.push(pid);
      },
      removeLock: () => {
        stored = null;
        removed += 1;
      },
    },
    written: written,
    get removed() {
      return removed;
    },
  } as unknown as { fs: SingleFlightFs; written: number[]; removed: number };
}

describe('acquireSingleFlight', () => {
  it('acquires when no lock file exists', () => {
    const { fs, written } = makeSingleFlightFs(null);
    const result = acquireSingleFlight(fs, 555, () => true);
    assert.deepEqual(result, { kind: 'acquired' });
    assert.deepEqual(written, [555]);
  });

  it('refuses a concurrent second invocation when the recorded PID is alive', () => {
    const { fs } = makeSingleFlightFs(111);
    const result = acquireSingleFlight(fs, 555, (pid) => pid === 111);
    assert.deepEqual(result, { kind: 'already-running', pid: 111 });
  });

  it('replaces a stale lock naming a dead PID', () => {
    const { fs, written } = makeSingleFlightFs(999);
    const result = acquireSingleFlight(fs, 555, (pid) => pid !== 999);
    assert.deepEqual(result, { kind: 'acquired' });
    assert.deepEqual(written, [555]);
  });

  it('releaseSingleFlight removes the lock', () => {
    const { fs } = makeSingleFlightFs(555);
    releaseSingleFlight(fs);
    assert.equal(fs.readLockPid(), null);
  });
});

// ── shouldDispatchFromCallback ─────────────────────────────────────────────────

describe('shouldDispatchFromCallback', () => {
  it('dispatches on a genuine Queued transition with no active sentinel', () => {
    assert.equal(shouldDispatchFromCallback({ NEW_STATUS: 'Queued', OLD_STATUS: 'To Do' }), true);
  });

  it('refuses when the new status is not Queued', () => {
    assert.equal(shouldDispatchFromCallback({ NEW_STATUS: 'Blocked', OLD_STATUS: 'In Progress' }), false);
  });

  it('refuses when the old status was already Queued', () => {
    assert.equal(shouldDispatchFromCallback({ NEW_STATUS: 'Queued', OLD_STATUS: 'Queued' }), false);
  });

  it('refuses a worker\'s own write, even Queued<-not-Queued, when BACKLOG_DISPATCH_ACTIVE is set', () => {
    assert.equal(
      shouldDispatchFromCallback({ NEW_STATUS: 'Queued', OLD_STATUS: 'To Do', BACKLOG_DISPATCH_ACTIVE: '1' }),
      false,
    );
  });

  it('is true (not a callback at all) when NEW_STATUS/OLD_STATUS are absent — the timer/gh-poll triggers', () => {
    assert.equal(shouldDispatchFromCallback({}), true);
  });
});

// ── selectNextTask ───────────────────────────────────────────────────────────

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'AU-1',
  status: TASK_STATUS.QUEUED,
  tier: TIER.MINOR,
  lane: LANE.LOCAL,
  path: EXECUTION_PATH.DIRECT,
  filesToTouch: [],
  dependsOn: [],
  attempts: 0,
  priority: 0,
  queuedAt: 0,
  ...overrides,
});

describe('selectNextTask', () => {
  it('returns null when there is nothing queued', () => {
    assert.equal(selectNextTask([]), null);
  });

  it('picks the higher-priority task regardless of queue order', () => {
    const low = baseTask({ id: 'AU-1', priority: 1, queuedAt: 0 });
    const high = baseTask({ id: 'AU-2', priority: 5, queuedAt: 10 });
    assert.equal(selectNextTask([low, high])?.id, 'AU-2');
  });

  it('breaks a priority tie by age (earlier queuedAt wins)', () => {
    const older = baseTask({ id: 'AU-1', priority: 3, queuedAt: 5 });
    const newer = baseTask({ id: 'AU-2', priority: 3, queuedAt: 50 });
    assert.equal(selectNextTask([newer, older])?.id, 'AU-1');
  });
});

// ── runOnce: wiring order via recording doubles ────────────────────────────────

function freeSlots(): SlotRegistry {
  return {
    slots: [
      { name: 'dispatch-a', path: '/slots/dispatch-a', lane: null, taskId: null, pid: null, lockfileHash: null },
    ],
  };
}

function noopMaintenanceContext(tasks: Task[]): MaintenanceContext {
  return {
    now: 0,
    ttlMs: 60_000,
    isPidAlive: () => true,
    tasks,
    fs: {
      readSlots: () => ({ slots: [] }),
      writeSlots: () => {},
      readLocks: () => [],
      removeLock: () => {},
    },
    gh: { isPrMerged: () => false },
    backlog: { setStatus: () => {} },
    git: {
      hasPendingBacklogChanges: () => false,
      commitBacklogChanges: () => {},
      saveWipAndPush: () => ({ pushSucceeded: true }),
    },
    killProcess: () => {},
  };
}

function makeRunOnceContext(overrides: Partial<RunOnceContext> & { tasks: Task[] }, calls: string[]): RunOnceContext {
  return {
    shouldSelect: true,
    maintenance: noopMaintenanceContext(overrides.tasks),
    slots: freeSlots(),
    writeSlots: () => calls.push('writeSlots'),
    mainCheckoutPath: '/repo',
    currentPid: 4242,
    attempt: (task) => task.attempts + 1,
    onBlock: () => calls.push('onBlock'),
    remoteBranches: [],
    parentBranchOf: () => null,
    runGit: (args) => calls.push(`runGit(${args.join(' ')})`),
    writeLock: () => calls.push('writeLock'),
    setInProgress: () => calls.push('setInProgress'),
    resetInjectorCache: () => calls.push('resetInjectorCache'),
    buildPrompt: () => 'assembled prompt',
    workerSystemPromptPath: '.claude/skills/catalyst-backlog/worker-system-prompt.md',
    laneConfig: {
      slotsRoot: '.claude/worktrees',
      slots: ['dispatch-a'],
      attempts: 3,
      lanes: {
        local: {
          settings: 'scripts/backlog/lanes/local.settings.json',
          maxParallel: 1,
          bare: true,
          effort: 'medium',
          maxTurns: 40,
          timeoutMinutes: 30,
        },
        frontier: {
          settings: 'scripts/backlog/lanes/frontier.settings.json',
          maxParallel: 2,
          bare: false,
          model: { direct: 'sonnet', sdd: 'opus' },
          maxTurns: 120,
          maxBudgetUsd: 5,
          timeoutMinutes: 90,
        },
      },
    },
    loadLocalSettings: () => ({ model: 'qwen/qwen3.8-27b', permissions: { allow: ['Read'] } }),
    loadFrontierSettings: () => ({ model: 'sonnet' }),
    spawnWorker: () => {
      calls.push('spawnWorker');
      return { lines: ['{"type":"result","subtype":"success","is_error":false}'] };
    },
    logPathFor: () => '.backlog/.dispatch/AU-1/intento-1/run.log',
    buildCloseRunners: () => ({
      scopeCheck: () => {
        calls.push('scopeCheck');
        return { ok: true };
      },
      formatLintTest: () => {
        calls.push('formatLintTest');
        return { ok: true };
      },
      reviewer: () => {
        calls.push('reviewer');
        return { ok: true };
      },
      acCheck: () => {
        calls.push('acCheck');
        return { ok: true };
      },
      openPr: () => {
        calls.push('openPr');
        return { ok: true };
      },
      releaseSlot: () => calls.push('releaseSlot'),
      recomputeParent: () => calls.push('recomputeParent'),
      drain: () => calls.push('drain'),
      saveWork: () => {
        calls.push('saveWork');
        return { pushSucceeded: true };
      },
      block: () => calls.push('block'),
      blockKeepSlot: () => calls.push('blockKeepSlot'),
    }),
    ...overrides,
  };
}

describe('runOnce', () => {
  it('runs maintenance and stops right there when the anti-loop guard says not to select', () => {
    const calls: string[] = [];
    const ctx = makeRunOnceContext({ tasks: [], shouldSelect: false }, calls);
    const result = runOnce(ctx);

    assert.deepEqual(result.outcome, { kind: 'skipped-by-guard' });
    assert.deepEqual(calls, []);
  });

  it('reports no-queued-task when nothing is Queued, after maintenance', () => {
    const calls: string[] = [];
    const ctx = makeRunOnceContext({ tasks: [baseTask({ status: TASK_STATUS.TO_DO })] }, calls);
    const result = runOnce(ctx);

    assert.deepEqual(result.outcome, { kind: 'no-queued-task' });
  });

  it('blocks via onBlock when the selected task fails a guard, and dispatches nothing further', () => {
    const calls: string[] = [];
    const untriaged = baseTask({ tier: undefined });
    const ctx = makeRunOnceContext({ tasks: [untriaged] }, calls);
    const result = runOnce(ctx);

    assert.equal(result.outcome.kind, 'blocked');
    assert.deepEqual(calls, ['onBlock']);
  });

  it('leaves the task Queued (waiting) when no slot is free, without touching the launch pipeline', () => {
    const calls: string[] = [];
    const busy: SlotRegistry = {
      slots: [{ name: 'dispatch-a', path: '/slots/dispatch-a', lane: LANE.LOCAL, taskId: 'AU-9', pid: 1, lockfileHash: null }],
    };
    const ctx = makeRunOnceContext({ tasks: [baseTask()], slots: busy }, calls);
    const result = runOnce(ctx);

    assert.deepEqual(result.outcome, { kind: 'waiting', reason: 'no-free-slot' });
    assert.deepEqual(calls, []);
  });

  it('wires the full happy path in order: slot -> lock -> in-progress -> injector reset -> spawn -> close', () => {
    const calls: string[] = [];
    const ctx = makeRunOnceContext({ tasks: [baseTask()] }, calls);
    const result = runOnce(ctx);

    assert.equal(result.outcome.kind, 'dispatched');
    assert.deepEqual(calls, [
      'runGit(reset --hard)',
      'runGit(clean -fd)',
      'runGit(fetch)',
      'runGit(checkout -b task/AU-1 main)',
      'writeLock',
      'setInProgress',
      'resetInjectorCache',
      'spawnWorker',
      'scopeCheck',
      'formatLintTest',
      'reviewer',
      'acCheck',
      'openPr',
      'releaseSlot',
      'recomputeParent',
      'drain',
    ]);
  });

  it('writes the lock with BACKLOG_DISPATCH_ACTIVE carried in the launch env (checked via the recorded launch, not the lock)', () => {
    const calls: string[] = [];
    let capturedLaunchEnv: Record<string, string> | undefined;
    const ctx = makeRunOnceContext(
      {
        tasks: [baseTask()],
        spawnWorker: (launch) => {
          capturedLaunchEnv = launch.env;
          calls.push('spawnWorker');
          return { lines: ['{"type":"result","subtype":"success","is_error":false}'] };
        },
      },
      calls,
    );
    runOnce(ctx);

    assert.equal(capturedLaunchEnv?.BACKLOG_DISPATCH_ACTIVE, '1');
  });

  it('diverts to save-work/block/release-slot when the worker stream ends in a crash (no result event)', () => {
    const calls: string[] = [];
    const ctx = makeRunOnceContext(
      {
        tasks: [baseTask()],
        spawnWorker: () => {
          calls.push('spawnWorker');
          return { lines: ['{"type":"assistant","message":{"role":"assistant","content":[]}}'] };
        },
      },
      calls,
    );
    const result = runOnce(ctx);

    assert.equal(result.outcome.kind, 'dispatched');
    assert.deepEqual(calls.slice(calls.indexOf('spawnWorker')), ['spawnWorker', 'saveWork', 'block', 'releaseSlot']);
  });
});
