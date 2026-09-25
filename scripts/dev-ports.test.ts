import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';

import { computeDevPorts, computePortOffset, isSameDirectory } from './dev-ports.ts';

describe('computePortOffset', () => {
  it('derives a deterministic offset in [1, 99] from a fixed path', () => {
    // Expected value pinned by running computePortOffset() itself against the fixed input below
    // (sha256 of the path, first 4 bytes mod 99, +1) — regenerate by calling the function directly
    // if OFFSET_RANGE/OFFSET_MIN ever change.
    assert.equal(computePortOffset('/tmp/fixed-worktree-a'), 93);
    assert.equal(computePortOffset('/tmp/fixed-worktree-b'), 78);
  });

  it('stays within the [1, 99] range for an arbitrary path', () => {
    const offset = computePortOffset('/Users/someone/Projects/aurora-catalyst/.claude/worktrees/T-1');
    assert.ok(offset >= 1 && offset <= 99, `offset ${offset} out of range`);
  });
});

describe('isSameDirectory', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dev-ports-test-'));
  const otherDir = mkdtempSync(join(tmpdir(), 'dev-ports-test-'));

  after(() => {
    rmSync(dir, { recursive: true, force: true });
    rmSync(otherDir, { recursive: true, force: true });
  });

  it('is true for the same path given twice', () => {
    assert.equal(isSameDirectory(dir, dir), true);
  });

  it('is false for two different directories', () => {
    assert.equal(isSameDirectory(dir, otherDir), false);
  });

  it('is true across a case-different path on a case-insensitive filesystem', (t) => {
    const upperCased = dir.toUpperCase();
    let sameOnDisk: boolean;
    try {
      sameOnDisk = isSameDirectory(dir, upperCased);
    } catch {
      t.skip('case-insensitive path variant does not resolve on this filesystem');
      return;
    }
    assert.equal(sameOnDisk, true);
  });
});

describe('computeDevPorts', () => {
  const mainRoot = mkdtempSync(join(tmpdir(), 'dev-ports-main-'));
  const worktreeRoot = mkdtempSync(join(tmpdir(), 'dev-ports-worktree-'));

  after(() => {
    rmSync(mainRoot, { recursive: true, force: true });
    rmSync(worktreeRoot, { recursive: true, force: true });
  });

  it('returns 9080/4200 when worktreeRoot and mainRoot are the same directory', () => {
    assert.deepEqual(computeDevPorts(mainRoot, mainRoot), { backend: 9080, frontend: 4200 });
  });

  it('returns an offset pair, different from main, for a worktree path', () => {
    const ports = computeDevPorts(worktreeRoot, mainRoot);
    assert.notEqual(ports.backend, 9080);
    assert.notEqual(ports.frontend, 4200);
    assert.equal(ports.backend - 9080, ports.frontend - 4200);
    const offset = ports.backend - 9080;
    assert.ok(offset >= 1 && offset <= 99, `offset ${offset} out of range`);
  });

  it('is stable for the same worktree path across calls', () => {
    const first = computeDevPorts(worktreeRoot, mainRoot);
    const second = computeDevPorts(worktreeRoot, mainRoot);
    assert.deepEqual(first, second);
  });

  it('derives both ports from computePortOffset(worktreeRoot), not from mainRoot', () => {
    const ports = computeDevPorts(worktreeRoot, mainRoot);
    const offset = computePortOffset(worktreeRoot);
    assert.equal(ports.backend, 9080 + offset);
    assert.equal(ports.frontend, 4200 + offset);
  });

  describe('two different worktree paths sharing the same mainRoot', () => {
    // Fixed, pre-existing paths (not mkdtempSync's random suffix) so the offsets below stay pinned
    // across runs — same inputs as the computePortOffset pinned-value test above (93 and 78).
    const worktreeA = '/tmp/fixed-worktree-a';
    const worktreeB = '/tmp/fixed-worktree-b';

    before(() => {
      mkdirSync(worktreeA, { recursive: true });
      mkdirSync(worktreeB, { recursive: true });
    });

    after(() => {
      rmSync(worktreeA, { recursive: true, force: true });
      rmSync(worktreeB, { recursive: true, force: true });
    });

    it('produces a different port pair for each worktree', () => {
      const portsA = computeDevPorts(worktreeA, mainRoot);
      const portsB = computeDevPorts(worktreeB, mainRoot);
      assert.deepEqual(portsA, { backend: 9080 + 93, frontend: 4200 + 93 });
      assert.deepEqual(portsB, { backend: 9080 + 78, frontend: 4200 + 78 });
      assert.notDeepEqual(portsA, portsB);
    });
  });
});
