/**
 * TDD spec for `scripts/backlog/guards.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/guards.test.ts`
 *
 * Covers the six dispatch guards from `specs/backlog-task-dispatcher/spec.md` — "Six dispatch
 * guards over the selected task" — in their fixed evaluation order, plus the requeue-vs-block
 * distinction design.md calls out explicitly: an unmet-but-known dependency leaves the task
 * `Queued` (wait/requeue), while an unresolvable dependency id or an exhausted-attempts task is a
 * hard `Blocked` (block).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { evaluateGuards, SECURITY_PATH_PATTERNS } from './guards.js';
import { LANE, TASK_STATUS, type Board, type SlotRegistry, type Task } from './types.js';

// ── Fixtures ────────────────────────────────────────────────────────────────

const baseTask = (overrides: Partial<Task> = {}): Task => ({
  id: 'AU-1',
  status: TASK_STATUS.QUEUED,
  tier: 'minor',
  lane: LANE.LOCAL,
  path: 'direct',
  bc: 'backlog',
  filesToTouch: ['scripts/backlog/guards.ts'],
  dependsOn: [],
  attempts: 0,
  priority: 1,
  queuedAt: 0,
  ...overrides,
});

const emptyBoard: Board = { tasksById: {} };

const freeSlots = (): SlotRegistry => ({
  slots: [
    { name: 'dispatch-a', path: '/slots/a', lane: null, taskId: null, pid: null, lockfileHash: null },
    { name: 'dispatch-b', path: '/slots/b', lane: null, taskId: null, pid: null, lockfileHash: null },
    { name: 'dispatch-c', path: '/slots/c', lane: null, taskId: null, pid: null, lockfileHash: null },
  ],
});

// ── Guard 1: missing triage ───────────────────────────────────────────────────

describe('evaluateGuards — guard 1: missing triage', () => {
  for (const missing of ['tier', 'lane', 'path'] as const) {
    it(`blocks when ${missing} is missing`, () => {
      const task = baseTask({ [missing]: undefined });
      const result = evaluateGuards(task, emptyBoard, freeSlots());
      assert.equal(result.kind, 'block');
      if (result.kind === 'block') {
        assert.equal(result.reason, 'missing-triage');
        assert.match(result.comment, /sin triage/i);
      }
    });
  }
});

// ── Guard 2: Complex on local ─────────────────────────────────────────────────

describe('evaluateGuards — guard 2: Complex on local', () => {
  it('blocks tier:complex + lane:local', () => {
    const task = baseTask({ tier: 'complex', lane: LANE.LOCAL });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'complex-on-local');
      assert.match(result.comment, /frontier/i);
    }
  });

  it('does not block tier:complex + lane:frontier', () => {
    const task = baseTask({ tier: 'complex', lane: LANE.FRONTIER });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.notEqual(result.kind, 'block');
  });
});

// ── Guard 3: dependencies (wait vs block) ─────────────────────────────────────

describe('evaluateGuards — guard 3: dependencies', () => {
  it('waits (requeues) when a known dependency is not yet Done', () => {
    const board: Board = {
      tasksById: {
        'AU-2': baseTask({ id: 'AU-2', status: TASK_STATUS.IN_PROGRESS }),
      },
    };
    const task = baseTask({ dependsOn: ['AU-2'] });
    const result = evaluateGuards(task, board, freeSlots());
    assert.equal(result.kind, 'wait');
    if (result.kind === 'wait') {
      assert.equal(result.reason, 'dependency-not-done');
    }
  });

  it('proceeds past guard 3 when every dependency is Done', () => {
    const board: Board = {
      tasksById: {
        'AU-2': baseTask({ id: 'AU-2', status: TASK_STATUS.DONE }),
      },
    };
    const task = baseTask({ dependsOn: ['AU-2'] });
    const result = evaluateGuards(task, board, freeSlots());
    assert.equal(result.kind, 'launch');
  });

  it('blocks (does not requeue) an unresolvable dependency id', () => {
    const task = baseTask({ dependsOn: ['AU-does-not-exist'] });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'unknown-dependency');
      assert.match(result.comment, /dependencia desconocida/i);
    }
  });
});

// ── Guard 4: security path on local ───────────────────────────────────────────

describe('evaluateGuards — guard 4: security path on local', () => {
  it('blocks a local-lane task declaring a file under a security path', () => {
    const securityFile = SECURITY_PATH_PATTERNS[0];
    const task = baseTask({ lane: LANE.LOCAL, filesToTouch: [`backend/src/${securityFile}foo.ts`] });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'security-path-on-local');
    }
  });

  it('does not block the same declared file on the frontier lane', () => {
    const securityFile = SECURITY_PATH_PATTERNS[0];
    const task = baseTask({ lane: LANE.FRONTIER, filesToTouch: [`backend/src/${securityFile}foo.ts`] });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.notEqual(result.kind, 'block');
  });
});

// ── Guard 5: attempts exhausted ────────────────────────────────────────────────

describe('evaluateGuards — guard 5: attempts exhausted', () => {
  it('blocks when attempts already reached the cap (3)', () => {
    const task = baseTask({ attempts: 3 });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'attempts-exhausted');
    }
  });

  it('does not block below the cap', () => {
    const task = baseTask({ attempts: 2 });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.notEqual(result.kind, 'block');
  });
});

// ── Guard 6: no free slot ──────────────────────────────────────────────────────

describe('evaluateGuards — guard 6: no free slot', () => {
  it('waits (requeues) when the local lane cap (1) is already occupied', () => {
    const busySlots: SlotRegistry = {
      slots: [
        { name: 'dispatch-a', path: '/slots/a', lane: LANE.LOCAL, taskId: 'AU-9', pid: 123, lockfileHash: null },
        { name: 'dispatch-b', path: '/slots/b', lane: null, taskId: null, pid: null, lockfileHash: null },
        { name: 'dispatch-c', path: '/slots/c', lane: null, taskId: null, pid: null, lockfileHash: null },
      ],
    };
    const task = baseTask({ lane: LANE.LOCAL });
    const result = evaluateGuards(task, emptyBoard, busySlots);
    assert.equal(result.kind, 'wait');
    if (result.kind === 'wait') {
      assert.equal(result.reason, 'no-free-slot');
    }
  });

  it('waits when both of the frontier lane slots (cap 2) are occupied', () => {
    const busySlots: SlotRegistry = {
      slots: [
        { name: 'dispatch-a', path: '/slots/a', lane: LANE.FRONTIER, taskId: 'AU-8', pid: 1, lockfileHash: null },
        { name: 'dispatch-b', path: '/slots/b', lane: LANE.FRONTIER, taskId: 'AU-9', pid: 2, lockfileHash: null },
        { name: 'dispatch-c', path: '/slots/c', lane: null, taskId: null, pid: null, lockfileHash: null },
      ],
    };
    const task = baseTask({ lane: LANE.FRONTIER, tier: 'medium' });
    const result = evaluateGuards(task, emptyBoard, busySlots);
    assert.equal(result.kind, 'wait');
    if (result.kind === 'wait') {
      assert.equal(result.reason, 'no-free-slot');
    }
  });

  it('launches when a slot is free for the lane', () => {
    const task = baseTask({ lane: LANE.LOCAL });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'launch');
  });
});

// ── Ordering: first matching guard wins ───────────────────────────────────────

describe('evaluateGuards — evaluation order', () => {
  it('reports missing triage even when the task would also fail a later guard', () => {
    // Missing lane AND (incidentally) attempts exhausted — guard 1 must win.
    const task = baseTask({ lane: undefined, attempts: 5 });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'missing-triage');
    }
  });

  it('reports complex-on-local before checking dependencies', () => {
    const task = baseTask({ tier: 'complex', lane: LANE.LOCAL, dependsOn: ['unknown'] });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'complex-on-local');
    }
  });

  it('reports the unmet dependency before the security-path check', () => {
    const securityFile = SECURITY_PATH_PATTERNS[0];
    const board: Board = {
      tasksById: { 'AU-2': baseTask({ id: 'AU-2', status: TASK_STATUS.TO_DO }) },
    };
    const task = baseTask({
      lane: LANE.LOCAL,
      dependsOn: ['AU-2'],
      filesToTouch: [`backend/src/${securityFile}foo.ts`],
    });
    const result = evaluateGuards(task, board, freeSlots());
    assert.equal(result.kind, 'wait');
    if (result.kind === 'wait') {
      assert.equal(result.reason, 'dependency-not-done');
    }
  });

  it('reports the security path before the attempts-exhausted check', () => {
    const securityFile = SECURITY_PATH_PATTERNS[0];
    const task = baseTask({
      lane: LANE.LOCAL,
      filesToTouch: [`backend/src/${securityFile}foo.ts`],
      attempts: 3,
    });
    const result = evaluateGuards(task, emptyBoard, freeSlots());
    assert.equal(result.kind, 'block');
    if (result.kind === 'block') {
      assert.equal(result.reason, 'security-path-on-local');
    }
  });
});
