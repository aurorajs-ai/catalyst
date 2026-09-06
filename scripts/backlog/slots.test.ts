/**
 * TDD spec for `scripts/backlog/slots.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/slots.test.ts`
 *
 * Part 1 (task 3.5/3.6) — slot/lock lifecycle: acquire, heartbeat refresh, dead-PID detection,
 * expired-TTL detection, release, double-acquire refused, and lane capacity caps (1 local, 2
 * frontier). Implements `specs/backlog-task-dispatcher/spec.md` — "Lane capacity caps".
 *
 * Part 2 (task 3.7/3.8) — branch resolution and slot preparation (reset/clean/fetch/checkout, via
 * an injectable git runner so no real repo is touched). Implements "Slot acquisition and branch
 * resolution".
 *
 * Filesystem tests use `node:fs` temp dirs under `os.tmpdir()` — never the repo itself.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  acquireSlot,
  computeLockfileHash,
  isLockAlive,
  lockFilePath,
  needsInstall,
  prepareSlot,
  readLock,
  refreshHeartbeat,
  releaseLock,
  releaseSlot,
  resolveBranch,
  writeLock,
} from './slots.js';
import { LANE, type DispatchLock, type SlotInfo } from './types.js';

const freeSlot = (name: string): SlotInfo => ({
  name,
  path: `/slots/${name}`,
  lane: null,
  taskId: null,
  pid: null,
  lockfileHash: null,
});

const threeFreeSlots = (): SlotInfo[] => [freeSlot('dispatch-a'), freeSlot('dispatch-b'), freeSlot('dispatch-c')];

// ── acquireSlot ────────────────────────────────────────────────────────────────

describe('acquireSlot', () => {
  it('acquires a free slot for the requested lane', () => {
    const result = acquireSlot(LANE.LOCAL, 'AU-1', { slots: threeFreeSlots() });
    assert.equal(result.kind, 'acquired');
    if (result.kind === 'acquired') {
      assert.equal(result.slot.taskId, 'AU-1');
      assert.equal(result.slot.lane, LANE.LOCAL);
    }
  });

  it('refuses a double-acquire for a task that already holds a slot', () => {
    const slots = threeFreeSlots();
    slots[0] = { ...slots[0], lane: LANE.LOCAL, taskId: 'AU-1', pid: 111 };
    const result = acquireSlot(LANE.LOCAL, 'AU-1', { slots });
    assert.equal(result.kind, 'already-locked');
  });

  it('caps the local lane at 1 concurrent slot', () => {
    const slots = threeFreeSlots();
    slots[0] = { ...slots[0], lane: LANE.LOCAL, taskId: 'AU-9', pid: 111 };
    const result = acquireSlot(LANE.LOCAL, 'AU-2', { slots });
    assert.equal(result.kind, 'no-free-slot');
  });

  it('caps the frontier lane at 2 concurrent slots', () => {
    const slots = threeFreeSlots();
    slots[0] = { ...slots[0], lane: LANE.FRONTIER, taskId: 'AU-8', pid: 1 };
    slots[1] = { ...slots[1], lane: LANE.FRONTIER, taskId: 'AU-9', pid: 2 };
    const result = acquireSlot(LANE.FRONTIER, 'AU-10', { slots });
    assert.equal(result.kind, 'no-free-slot');
  });

  it('allows a second frontier task while the local lane is untouched', () => {
    const slots = threeFreeSlots();
    slots[0] = { ...slots[0], lane: LANE.FRONTIER, taskId: 'AU-8', pid: 1 };
    const result = acquireSlot(LANE.FRONTIER, 'AU-9', { slots });
    assert.equal(result.kind, 'acquired');
  });
});

// ── releaseSlot ────────────────────────────────────────────────────────────────

describe('releaseSlot', () => {
  it('frees the slot holding the task, preserving its lockfileHash', () => {
    const slots = threeFreeSlots();
    slots[0] = { ...slots[0], lane: LANE.LOCAL, taskId: 'AU-1', pid: 111, lockfileHash: 'abc123' };
    const result = releaseSlot('AU-1', { slots });
    const released = result.slots.find((slot) => slot.name === 'dispatch-a');
    assert.ok(released);
    assert.equal(released?.taskId, null);
    assert.equal(released?.lane, null);
    assert.equal(released?.pid, null);
    assert.equal(released?.lockfileHash, 'abc123');
  });

  it('is a no-op when no slot holds the given task', () => {
    const slots = threeFreeSlots();
    const result = releaseSlot('AU-999', { slots });
    assert.deepEqual(result.slots, slots);
  });
});

// ── isLockAlive ──────────────────────────────────────────────────────────────

describe('isLockAlive', () => {
  const baseLock: DispatchLock = {
    taskId: 'AU-1',
    slot: 'dispatch-a',
    pid: 4242,
    startedAt: '2026-09-06T10:00:00.000Z',
    heartbeatAt: '2026-09-06T10:05:00.000Z',
    lane: LANE.LOCAL,
    attempt: 1,
    branch: 'task/AU-1',
  };
  const now = Date.parse('2026-09-06T10:06:00.000Z'); // 1 min after heartbeat
  const ttlMs = 5 * 60 * 1000; // 5 min

  it('is alive when the process check passes and the heartbeat is within TTL', () => {
    assert.equal(isLockAlive(baseLock, now, ttlMs, () => true), true);
  });

  it('is dead when process.kill(pid, 0) throws (dead PID)', () => {
    assert.equal(isLockAlive(baseLock, now, ttlMs, () => false), false);
  });

  it('is dead when the heartbeat is older than the TTL, even if the process is alive', () => {
    const staleNow = Date.parse('2026-09-06T10:20:00.000Z'); // 15 min after heartbeat
    assert.equal(isLockAlive(baseLock, staleNow, ttlMs, () => true), false);
  });
});

// ── Lock file read/write/release round trip ───────────────────────────────────

describe('lock file persistence', () => {
  it('round-trips a lock through write/read/release', () => {
    const dispatchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-dispatch-'));
    const lock: DispatchLock = {
      taskId: 'AU-7',
      slot: 'dispatch-b',
      pid: 555,
      startedAt: '2026-09-06T09:00:00.000Z',
      heartbeatAt: '2026-09-06T09:00:00.000Z',
      lane: LANE.FRONTIER,
      attempt: 1,
      branch: 'task/AU-7',
    };

    assert.equal(readLock(dispatchDir, 'AU-7'), null);

    writeLock(dispatchDir, lock);
    assert.ok(fs.existsSync(lockFilePath(dispatchDir, 'AU-7')));
    assert.deepEqual(readLock(dispatchDir, 'AU-7'), lock);

    releaseLock(dispatchDir, 'AU-7');
    assert.equal(readLock(dispatchDir, 'AU-7'), null);
  });

  it('refreshHeartbeat updates only heartbeatAt, in place on disk', () => {
    const dispatchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-dispatch-'));
    const lock: DispatchLock = {
      taskId: 'AU-3',
      slot: 'dispatch-a',
      pid: 111,
      startedAt: '2026-09-06T09:00:00.000Z',
      heartbeatAt: '2026-09-06T09:00:00.000Z',
      lane: LANE.LOCAL,
      attempt: 1,
      branch: 'task/AU-3',
    };
    writeLock(dispatchDir, lock);

    refreshHeartbeat(dispatchDir, 'AU-3', '2026-09-06T09:10:00.000Z');

    const reread = readLock(dispatchDir, 'AU-3');
    assert.equal(reread?.heartbeatAt, '2026-09-06T09:10:00.000Z');
    assert.equal(reread?.startedAt, '2026-09-06T09:00:00.000Z');
    assert.equal(reread?.pid, 111);
  });
});

// ── Install check (lockfile hash) ─────────────────────────────────────────────

describe('needsInstall / computeLockfileHash', () => {
  it('needsInstall is true when the slot hash differs from the current hash', () => {
    const slot: SlotInfo = { ...freeSlot('dispatch-a'), lockfileHash: 'old-hash' };
    assert.equal(needsInstall(slot, 'new-hash'), true);
  });

  it('needsInstall is false when the slot hash matches the current hash', () => {
    const slot: SlotInfo = { ...freeSlot('dispatch-a'), lockfileHash: 'same-hash' };
    assert.equal(needsInstall(slot, 'same-hash'), false);
  });

  it('needsInstall is true when the slot has never installed (null hash)', () => {
    const slot: SlotInfo = { ...freeSlot('dispatch-a'), lockfileHash: null };
    assert.equal(needsInstall(slot, 'any-hash'), true);
  });

  it('computeLockfileHash is deterministic for identical content', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-lockfile-'));
    const file = path.join(dir, 'pnpm-lock.yaml');
    fs.writeFileSync(file, 'lockfileVersion: 9.0\npackages: {}\n');
    const hashA = computeLockfileHash(file);
    const hashB = computeLockfileHash(file);
    assert.equal(hashA, hashB);
  });

  it('computeLockfileHash differs for different content', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'backlog-lockfile-'));
    const fileA = path.join(dir, 'a.yaml');
    const fileB = path.join(dir, 'b.yaml');
    fs.writeFileSync(fileA, 'packages: {}\n');
    fs.writeFileSync(fileB, 'packages: { foo: 1 }\n');
    assert.notEqual(computeLockfileHash(fileA), computeLockfileHash(fileB));
  });
});

// ── Branch resolution (task 3.7) ──────────────────────────────────────────────

describe('resolveBranch', () => {
  it('a retry checks out the existing remote task/<id> branch', () => {
    const result = resolveBranch({
      taskId: 'AU-12',
      parentBranch: null,
      remoteBranches: ['main', 'task/AU-12'],
    });
    assert.deepEqual(result, { ref: 'task/AU-12', base: 'existing' });
  });

  it('a first-time subtask branches from its parent\'s branch', () => {
    const result = resolveBranch({
      taskId: 'AU-13',
      parentBranch: 'task/AU-12',
      remoteBranches: ['main'],
    });
    assert.deepEqual(result, { ref: 'task/AU-13', base: 'task/AU-12' });
  });

  it('a first-time non-subtask branches from main', () => {
    const result = resolveBranch({
      taskId: 'AU-14',
      parentBranch: null,
      remoteBranches: ['main'],
    });
    assert.deepEqual(result, { ref: 'task/AU-14', base: 'main' });
  });
});

// ── Slot preparation: reset, clean, fetch, checkout-or-create (task 3.8) ──────

describe('prepareSlot', () => {
  it('resets and cleans before fetching, then checks out an existing branch', () => {
    const calls: Array<{ args: string[]; cwd: string }> = [];
    const runGit = (args: string[], cwd: string) => {
      calls.push({ args, cwd });
    };

    const result = prepareSlot({
      slotPath: '/slots/dispatch-a',
      taskId: 'AU-12',
      parentBranch: null,
      remoteBranches: ['main', 'task/AU-12'],
      runGit,
    });

    assert.deepEqual(result, { ref: 'task/AU-12', base: 'existing' });
    assert.deepEqual(
      calls.map((call) => call.args),
      [
        ['reset', '--hard'],
        ['clean', '-fd'],
        ['fetch'],
        ['checkout', 'task/AU-12'],
      ],
    );
    assert.ok(calls.every((call) => call.cwd === '/slots/dispatch-a'));
  });

  it('creates a fresh branch from the parent branch for a first-time subtask', () => {
    const calls: string[][] = [];
    const runGit = (args: string[]) => {
      calls.push(args);
    };

    const result = prepareSlot({
      slotPath: '/slots/dispatch-b',
      taskId: 'AU-13',
      parentBranch: 'task/AU-12',
      remoteBranches: ['main'],
      runGit,
    });

    assert.deepEqual(result, { ref: 'task/AU-13', base: 'task/AU-12' });
    assert.deepEqual(calls, [
      ['reset', '--hard'],
      ['clean', '-fd'],
      ['fetch'],
      ['checkout', '-b', 'task/AU-13', 'task/AU-12'],
    ]);
  });

  it('creates a fresh branch from main for a first-time non-subtask', () => {
    const calls: string[][] = [];
    const runGit = (args: string[]) => {
      calls.push(args);
    };

    const result = prepareSlot({
      slotPath: '/slots/dispatch-c',
      taskId: 'AU-14',
      parentBranch: null,
      remoteBranches: ['main'],
      runGit,
    });

    assert.deepEqual(result, { ref: 'task/AU-14', base: 'main' });
    assert.deepEqual(calls, [
      ['reset', '--hard'],
      ['clean', '-fd'],
      ['fetch'],
      ['checkout', '-b', 'task/AU-14', 'main'],
    ]);
  });
});
