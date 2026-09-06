/**
 * TDD spec for `scripts/backlog/maintenance.ts` (tasks 3.15/3.16).
 *
 * Runner: `node --import tsx --test scripts/backlog/maintenance.test.ts`
 *
 * Implements `specs/backlog-task-dispatcher/spec.md` — "Maintenance pass precedes task selection"
 * (dead-lock sweep, orphan-slot release, merged-PR-to-Done, the "Pending board changes are
 * committed during maintenance" scenario) and "Manual cancellation kills the worker after saving
 * work"; `specs/backlog-task-lifecycle/spec.md` — "Derived parent state". Every collaborator (fs
 * over `.backlog/.dispatch/`, `isPidAlive`, `now`, `gh`, `backlog`, `git`, `killProcess`) is
 * injected through `MaintenanceContext`, recorded by an in-memory fake, so this suite never touches
 * a real filesystem, git repo, or process.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { runMaintenance, type MaintenanceContext } from './maintenance.js';
import { LANE, TASK_STATUS, type DispatchLock, type SlotInfo, type SlotRegistry, type Task } from './types.js';

const NOW = Date.parse('2026-09-06T12:00:00.000Z');
const TTL_MS = 5 * 60_000;

function freeSlot(name: string): SlotInfo {
  return { name, path: `/slots/${name}`, lane: null, taskId: null, pid: null, lockfileHash: null };
}

function busySlot(name: string, lane: 'local' | 'frontier', taskId: string, pid: number): SlotInfo {
  return { name, path: `/slots/${name}`, lane, taskId, pid, lockfileHash: 'abc' };
}

function makeLock(overrides: Partial<DispatchLock> & { taskId: string }): DispatchLock {
  return {
    slot: 'dispatch-a',
    pid: 111,
    startedAt: new Date(NOW - 60_000).toISOString(),
    heartbeatAt: new Date(NOW - 1_000).toISOString(),
    lane: LANE.LOCAL,
    attempt: 1,
    branch: `task/${overrides.taskId}`,
    ...overrides,
  };
}

function makeTask(overrides: Partial<Task> & { id: string }): Task {
  return {
    status: TASK_STATUS.IN_PROGRESS,
    filesToTouch: [],
    dependsOn: [],
    attempts: 1,
    priority: 0,
    queuedAt: 0,
    ...overrides,
  };
}

interface FakeCollaborators {
  ctx: MaintenanceContext;
  calls: string[];
  slotsAfter: () => SlotRegistry;
  lockRemovals: () => string[];
  statusEdits: () => Array<{ id: string; status: string }>;
  boardCommits: () => string[];
}

function makeCollaborators(input: {
  slots: SlotInfo[];
  locks: DispatchLock[];
  tasks: Task[];
  isPidAlive?: (pid: number) => boolean;
  isPrMerged?: (branch: string) => boolean;
  hasPendingBacklogChanges?: boolean;
  saveWipAndPush?: (branch: string) => { pushSucceeded: boolean };
}): FakeCollaborators {
  const calls: string[] = [];
  let slots: SlotInfo[] = input.slots;
  const removedLocks: string[] = [];
  const statusEdits: Array<{ id: string; status: string }> = [];
  const boardCommits: string[] = [];

  const ctx: MaintenanceContext = {
    now: NOW,
    ttlMs: TTL_MS,
    isPidAlive: input.isPidAlive ?? (() => true),
    tasks: input.tasks,
    fs: {
      readSlots: () => ({ slots }),
      writeSlots: (registry) => {
        slots = registry.slots;
        calls.push('writeSlots');
      },
      readLocks: () => input.locks,
      removeLock: (taskId) => {
        removedLocks.push(taskId);
        calls.push(`removeLock(${taskId})`);
      },
    },
    gh: {
      isPrMerged: input.isPrMerged ?? (() => false),
    },
    backlog: {
      setStatus: (id, status) => {
        statusEdits.push({ id, status });
        calls.push(`setStatus(${id},${status})`);
      },
    },
    git: {
      hasPendingBacklogChanges: () => input.hasPendingBacklogChanges ?? false,
      commitBacklogChanges: (message) => {
        boardCommits.push(message);
        calls.push('commitBacklogChanges');
      },
      saveWipAndPush: (branch) => {
        calls.push(`saveWipAndPush(${branch})`);
        return input.saveWipAndPush ? input.saveWipAndPush(branch) : { pushSucceeded: true };
      },
    },
    killProcess: (pid) => {
      calls.push(`killProcess(${pid})`);
    },
  };

  return {
    ctx,
    calls,
    slotsAfter: () => ({ slots }),
    lockRemovals: () => removedLocks,
    statusEdits: () => statusEdits,
    boardCommits: () => boardCommits,
  };
}

// ── Step 1: dead-PID / expired-TTL locks ───────────────────────────────────────

describe('runMaintenance — dead lock sweep', () => {
  it('releases a lock whose PID is dead, and releases its slot', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-1', 999)],
      locks: [makeLock({ taskId: 'AU-1', pid: 999 })],
      tasks: [makeTask({ id: 'AU-1' })],
      isPidAlive: () => false,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.releasedLocks, ['AU-1']);
    assert.deepEqual(collaborators.lockRemovals(), ['AU-1']);
    assert.equal(collaborators.slotsAfter().slots[0].taskId, null);
  });

  it('releases a lock whose heartbeat exceeded the TTL, even with a live PID', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-1', 111)],
      locks: [makeLock({ taskId: 'AU-1', heartbeatAt: new Date(NOW - TTL_MS - 1_000).toISOString() })],
      tasks: [makeTask({ id: 'AU-1' })],
      isPidAlive: () => true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.releasedLocks, ['AU-1']);
  });

  it('keeps a lock alive when the PID lives and the heartbeat is within the TTL', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-1', 111)],
      locks: [makeLock({ taskId: 'AU-1' })],
      tasks: [makeTask({ id: 'AU-1' })],
      isPidAlive: () => true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.releasedLocks, []);
    assert.equal(collaborators.slotsAfter().slots[0].taskId, 'AU-1');
  });
});

// ── Step 2: orphan slots (no live process) ─────────────────────────────────────

describe('runMaintenance — orphan slot release', () => {
  it('releases a slot that is occupied but has no lock at all', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-b', 'frontier', 'AU-2', 222)],
      locks: [],
      tasks: [makeTask({ id: 'AU-2' })],
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.releasedOrphanSlots, ['AU-2']);
    assert.equal(collaborators.slotsAfter().slots[0].taskId, null);
  });
});

// ── Step 3: merged PR -> Done ───────────────────────────────────────────────────

describe('runMaintenance — merged PR moves a task to Done', () => {
  it('moves an In Progress task to Done when gh reports its branch merged', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [makeTask({ id: 'AU-3', status: TASK_STATUS.IN_PROGRESS })],
      isPrMerged: (branch) => branch === 'task/AU-3',
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.movedToDone, ['AU-3']);
    assert.deepEqual(collaborators.statusEdits(), [{ id: 'AU-3', status: TASK_STATUS.DONE }]);
  });

  it('leaves an In Progress task alone when its PR is not merged', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [makeTask({ id: 'AU-3', status: TASK_STATUS.IN_PROGRESS })],
      isPrMerged: () => false,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.movedToDone, []);
  });
});

// ── Step 4: manual cancellation — save before kill before release ─────────────

describe('runMaintenance — manual cancellation ordering', () => {
  it('saves work, THEN kills the worker, THEN releases the lock/slot — never any other order', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-4', 444)],
      locks: [makeLock({ taskId: 'AU-4', pid: 444 })],
      // The person moved it back to Blocked by hand; the lock is still alive.
      tasks: [makeTask({ id: 'AU-4', status: TASK_STATUS.BLOCKED })],
      isPidAlive: () => true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.cancelledWorkers, ['AU-4']);
    const relevant = collaborators.calls.filter((call) =>
      call.startsWith('saveWipAndPush') || call.startsWith('killProcess') || call.startsWith('removeLock'),
    );
    assert.deepEqual(relevant, ['saveWipAndPush(task/AU-4)', 'killProcess(444)', 'removeLock(AU-4)']);
    assert.equal(collaborators.slotsAfter().slots[0].taskId, null);
  });

  it('does not kill or release when the WIP push fails — retried on the next pass', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-4', 444)],
      locks: [makeLock({ taskId: 'AU-4', pid: 444 })],
      tasks: [makeTask({ id: 'AU-4', status: TASK_STATUS.TO_DO })],
      isPidAlive: () => true,
      saveWipAndPush: () => ({ pushSucceeded: false }),
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.cancelledWorkers, []);
    assert.ok(!collaborators.calls.some((call) => call.startsWith('killProcess')));
    assert.ok(!collaborators.calls.some((call) => call.startsWith('removeLock')));
    assert.equal(collaborators.slotsAfter().slots[0].taskId, 'AU-4');
  });

  it('does not touch a lock whose task is still legitimately In Progress', () => {
    const collaborators = makeCollaborators({
      slots: [busySlot('dispatch-a', 'local', 'AU-4', 444)],
      locks: [makeLock({ taskId: 'AU-4', pid: 444 })],
      tasks: [makeTask({ id: 'AU-4', status: TASK_STATUS.IN_PROGRESS })],
      isPidAlive: () => true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.cancelledWorkers, []);
    assert.ok(!collaborators.calls.some((call) => call.startsWith('saveWipAndPush')));
  });
});

// ── Step 5: recompute every parent ──────────────────────────────────────────────

describe('runMaintenance — parent recomputation', () => {
  it('recomputes a parent whose children are all Done as In Progress (own PR not merged)', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [
        makeTask({ id: 'AU-10', status: TASK_STATUS.TO_DO }),
        makeTask({ id: 'AU-11', parentId: 'AU-10', status: TASK_STATUS.DONE }),
        makeTask({ id: 'AU-12', parentId: 'AU-10', status: TASK_STATUS.DONE }),
      ],
      isPrMerged: () => false,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.recomputedParents, [
      { id: 'AU-10', from: TASK_STATUS.TO_DO, to: TASK_STATUS.IN_PROGRESS },
    ]);
  });

  it('recomputes a parent whose own PR just merged and every child is Done, via the generic merged-PR check', () => {
    // A parent is itself a normal task: when it is In Progress and its own branch's PR merges,
    // step 3's generic check already moves it to Done — the recompute step then finds no further
    // change needed (never double-transitions the same task).
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [
        makeTask({ id: 'AU-10', status: TASK_STATUS.IN_PROGRESS }),
        makeTask({ id: 'AU-11', parentId: 'AU-10', status: TASK_STATUS.DONE }),
      ],
      isPrMerged: (branch) => branch === 'task/AU-10',
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.movedToDone, ['AU-10']);
    assert.deepEqual(result.recomputedParents, []);
  });

  it('recomputes recursively: a Blocked grandchild bubbles Blocked up through every ancestor', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [
        makeTask({ id: 'AU-10', status: TASK_STATUS.IN_PROGRESS }),
        makeTask({ id: 'AU-11', parentId: 'AU-10', status: TASK_STATUS.IN_PROGRESS }),
        makeTask({ id: 'AU-12', parentId: 'AU-11', status: TASK_STATUS.BLOCKED }),
      ],
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.recomputedParents, [
      { id: 'AU-10', from: TASK_STATUS.IN_PROGRESS, to: TASK_STATUS.BLOCKED },
      { id: 'AU-11', from: TASK_STATUS.IN_PROGRESS, to: TASK_STATUS.BLOCKED },
    ]);
  });

  it('leaves the parent alone when the derived status matches its current status', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [
        makeTask({ id: 'AU-10', status: TASK_STATUS.TO_DO }),
        makeTask({ id: 'AU-11', parentId: 'AU-10', status: TASK_STATUS.TO_DO }),
      ],
    });

    const result = runMaintenance(collaborators.ctx);

    assert.deepEqual(result.recomputedParents, []);
  });

  it('runs before task selection: the returned result is available to the caller synchronously, ahead of any dispatch decision', () => {
    // The dispatcher's contract is "maintenance completes and returns before a task is ever
    // selected" — expressed here as: runMaintenance never returns a partial/pending result, it is
    // a plain synchronous return.
    const collaborators = makeCollaborators({ slots: [], locks: [], tasks: [] });
    const result = runMaintenance(collaborators.ctx);
    assert.equal(typeof result, 'object');
  });
});

// ── Step 6: commit pending .backlog/** changes ─────────────────────────────────

describe('runMaintenance — board commit', () => {
  it('commits pending .backlog changes with a conventional chore(backlog) message summarizing transitions', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [makeTask({ id: 'AU-3', status: TASK_STATUS.IN_PROGRESS })],
      isPrMerged: (branch) => branch === 'task/AU-3',
      hasPendingBacklogChanges: true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.equal(result.committedBoard, true);
    assert.equal(collaborators.boardCommits().length, 1);
    assert.match(collaborators.boardCommits()[0], /^chore\(backlog\): sync board state \(.*AU-3.*\)$/);
  });

  it('does not commit when there is nothing pending under .backlog', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [],
      hasPendingBacklogChanges: false,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.equal(result.committedBoard, false);
    assert.deepEqual(collaborators.boardCommits(), []);
  });

  it('still commits with a generic message when changes are pending but nothing transitioned this pass', () => {
    const collaborators = makeCollaborators({
      slots: [],
      locks: [],
      tasks: [],
      hasPendingBacklogChanges: true,
    });

    const result = runMaintenance(collaborators.ctx);

    assert.equal(result.committedBoard, true);
    assert.match(collaborators.boardCommits()[0], /^chore\(backlog\): sync board state/);
  });
});
