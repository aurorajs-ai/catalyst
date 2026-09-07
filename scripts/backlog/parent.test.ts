/**
 * TDD spec for `scripts/backlog/parent.ts`.
 *
 * Runner: `node --import tsx --test scripts/backlog/parent.test.ts`
 *
 * Covers `specs/backlog-task-lifecycle/spec.md` — "Derived parent state" (the full precedence
 * table, applied recursively to grandchildren) and "Reopening a Done parent" (a new `To Do` child
 * added after every prior child reached `Done` moves the parent back out of `Done`).
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { deriveParentStatus, type ParentDerivationNode } from './parent.js';
import { TASK_STATUS } from './types.js';

const leaf = (status: ParentDerivationNode['status']): ParentDerivationNode => ({ status });

describe('deriveParentStatus — precedence table', () => {
  it('returns null for an empty children list (no derivation)', () => {
    assert.equal(deriveParentStatus([], false), null);
  });

  it('all To Do -> To Do', () => {
    const children = [leaf(TASK_STATUS.TO_DO), leaf(TASK_STATUS.TO_DO)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.TO_DO);
  });

  it('all Done + own PR merged -> Done', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, true), TASK_STATUS.DONE);
  });

  it('all Done but own PR NOT merged -> In Progress', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('a mix of Done and To Do -> In Progress', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.TO_DO)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('any child Queued -> In Progress, even alongside To Do and Done', () => {
    const children = [leaf(TASK_STATUS.QUEUED), leaf(TASK_STATUS.TO_DO), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('any child In Progress -> In Progress', () => {
    const children = [leaf(TASK_STATUS.IN_PROGRESS), leaf(TASK_STATUS.TO_DO)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('any child Blocked wins over every other combination', () => {
    const children = [leaf(TASK_STATUS.BLOCKED), leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.QUEUED)];
    assert.equal(deriveParentStatus(children, true), TASK_STATUS.BLOCKED);
  });
});

describe('deriveParentStatus — recursive grandchild derivation', () => {
  it('uses a child-with-children\'s own derived status, not its stale literal status', () => {
    // The grandchild-parent's literal `status` field is deliberately wrong (Done) to prove the
    // derivation ignores it and recomputes from its own children instead.
    const grandchildParent: ParentDerivationNode = {
      status: TASK_STATUS.DONE,
      ownPrMerged: false,
      children: [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)],
    };
    // grandchildParent derives to In Progress (all Done, own PR not merged) — that must propagate
    // up as this node's effective status, not the literal (wrong) "Done" on the node itself.
    const children = [grandchildParent, leaf(TASK_STATUS.TO_DO)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('propagates a Blocked grandchild all the way up', () => {
    const grandchildParent: ParentDerivationNode = {
      status: TASK_STATUS.TO_DO,
      children: [leaf(TASK_STATUS.BLOCKED)],
    };
    const children = [grandchildParent, leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, true), TASK_STATUS.BLOCKED);
  });

  it('a fully Done grandchild subtree with its own PR merged counts as Done at the parent level', () => {
    const grandchildParent: ParentDerivationNode = {
      status: TASK_STATUS.TO_DO,
      ownPrMerged: true,
      children: [leaf(TASK_STATUS.DONE)],
    };
    const children = [grandchildParent, leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, true), TASK_STATUS.DONE);
  });
});

// G13: a child whose status could not be parsed is an unknown, not a To Do.
describe('deriveParentStatus — a child whose status is Unknown', () => {
  it('derives nothing at all, so the caller leaves the parent where it is', () => {
    assert.equal(deriveParentStatus([leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.UNKNOWN)], true), null);
  });

  it('never reads an Unknown child as To Do (which would move an all-Done parent off Done)', () => {
    assert.notEqual(deriveParentStatus([leaf(TASK_STATUS.UNKNOWN)], false), TASK_STATUS.TO_DO);
  });
});

describe('deriveParentStatus — reopening a Done parent', () => {
  it('a new To Do child added after all-Done-and-merged moves the parent out of Done', () => {
    const beforeNewChild = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(beforeNewChild, true), TASK_STATUS.DONE);

    const afterNewChild = [...beforeNewChild, leaf(TASK_STATUS.TO_DO)];
    const reopened = deriveParentStatus(afterNewChild, true);
    assert.notEqual(reopened, TASK_STATUS.DONE);
    assert.equal(reopened, TASK_STATUS.IN_PROGRESS);
  });
});
