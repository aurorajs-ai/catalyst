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
import { deriveParentStatus, effectiveStatus, type ParentDerivationNode } from './parent.js';
import { TASK_STATUS, TIER } from './types.js';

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

// ── AU-8, last point (2026-09-08, decision "Option B") ─────────────────────────
//
// When every child of a COMPLEX parent is Done and the parent's own PR has not merged yet, the
// pre-existing rule ("all Done but own PR NOT merged -> In Progress") left the parent stranded:
// nothing ever dispatched it again, so a Complex task's own close — running the change's
// verification gates over the accumulated diff its subtasks' merges left on `task/<parentId>`, and
// opening the final PR to `main` — had to happen by hand. The reconciler now enqueues the parent
// for exactly ONE automated close attempt on the frontier lane instead, but ONLY the first time:
// `closeAttempted` (maintenance.ts wires this from `task.attempts > 0`, the same filesystem-backed
// attempt-directory count guard 5 already caps dispatch retries with, so it is `true` the instant a
// close attempt is launched and stays `true` across a restart) tells this function whether that has
// already happened, so a SECOND pass over the same "all Done, not merged" children never re-derives
// `Queued` on top of whatever the close-attempt lifecycle (a live retry, a human's `Blocked` review)
// already put the parent in — see the "already attempted" tests below for why `null`, not a
// concrete status, is the only safe answer there.
describe('deriveParentStatus — Complex parent close attempt (AU-8)', () => {
  it('enqueues a Complex parent for its one close attempt the first time all children are Done', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false, TIER.COMPLEX, false), TASK_STATUS.QUEUED);
  });

  it('closeAttempted defaults to false, so an untriaged 4th argument still enqueues', () => {
    const children = [leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false, TIER.COMPLEX), TASK_STATUS.QUEUED);
  });

  it('never re-enqueues once a close attempt has already been dispatched — defers instead', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    // `null` means "leave the parent exactly where it is": the close attempt may be running
    // (In Progress), may have failed a gate and be sitting in Blocked for a person, or may be
    // re-queued for a retry after that person released it — none of those are this function's to
    // overwrite, and returning a concrete status here would fight whichever of them is true.
    assert.equal(deriveParentStatus(children, false, TIER.COMPLEX, true), null);
  });

  it('a merged PR still reaches Done even after a close attempt was recorded', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, true, TIER.COMPLEX, true), TASK_STATUS.DONE);
    assert.equal(deriveParentStatus(children, true, TIER.COMPLEX, false), TASK_STATUS.DONE);
  });

  it('a non-Complex parent is unaffected: it still just parks at In Progress', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false, TIER.MEDIUM, false), TASK_STATUS.IN_PROGRESS);
    assert.equal(deriveParentStatus(children, false, TIER.MINOR, false), TASK_STATUS.IN_PROGRESS);
  });

  it('a parent with no tier supplied at all keeps the pre-AU-8 behavior (never enqueues)', () => {
    const children = [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false), TASK_STATUS.IN_PROGRESS);
  });

  it('a Complex parent with no children is still unaffected (nothing to derive from)', () => {
    assert.equal(deriveParentStatus([], false, TIER.COMPLEX, false), null);
  });

  it("propagates a Complex grandchild-parent's own enqueue up through recursion", () => {
    // The grandchild is ITSELF a Complex parent whose children just finished and has never been
    // attempted — it derives to `Queued`. `effectiveStatus` reads that as this node's status, and
    // `Queued` is already one of the "anyActive" statuses the outer precedence rule (rule 2) treats
    // as In Progress — so the grandchild enqueuing itself is exactly what makes the great-parent
    // read as still active, with no separate case needed for it.
    const grandchildParent: ParentDerivationNode = {
      status: TASK_STATUS.IN_PROGRESS,
      ownPrMerged: false,
      tier: TIER.COMPLEX,
      closeAttempted: false,
      children: [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)],
    };
    const children = [grandchildParent, leaf(TASK_STATUS.DONE)];
    assert.equal(deriveParentStatus(children, false, TIER.COMPLEX, true), TASK_STATUS.IN_PROGRESS);
  });
});

describe('deriveParentStatus — recursive grandchild derivation', () => {
  it("uses a child-with-children's own derived status, not its stale literal status", () => {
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

// Defect 11 (2026-09-08): `effectiveStatus` is now exported so a caller outside this module —
// `dispatch.ts`'s `buildPrompt`, answering `prompt.ts`'s `isParentCloseAttempt` — can ask the SAME
// question `deriveParentStatus` already asks internally for each child, instead of computing a
// second, independent answer from a child's possibly-stale literal board status.
describe('effectiveStatus — the exported single answer to "what is this node really"', () => {
  it("returns a leaf's literal status as-is", () => {
    assert.equal(effectiveStatus(leaf(TASK_STATUS.IN_PROGRESS)), TASK_STATUS.IN_PROGRESS);
  });

  it('recomputes a parent-shaped node from its own children, ignoring its stale literal status', () => {
    const node: ParentDerivationNode = {
      status: TASK_STATUS.IN_PROGRESS, // stale — not yet written back this pass
      ownPrMerged: true,
      children: [leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.DONE)],
    };
    assert.equal(effectiveStatus(node), TASK_STATUS.DONE);
  });

  it('falls back to the literal status when there is nothing fresh to derive (rule 5, already attempted)', () => {
    const node: ParentDerivationNode = {
      status: TASK_STATUS.BLOCKED,
      ownPrMerged: false,
      tier: TIER.COMPLEX,
      closeAttempted: true,
      children: [leaf(TASK_STATUS.DONE)],
    };
    assert.equal(effectiveStatus(node), TASK_STATUS.BLOCKED);
  });
});

// G13: a child whose status could not be parsed is an unknown, not a To Do.
describe('deriveParentStatus — a child whose status is Unknown', () => {
  it('derives nothing at all, so the caller leaves the parent where it is', () => {
    assert.equal(
      deriveParentStatus([leaf(TASK_STATUS.DONE), leaf(TASK_STATUS.UNKNOWN)], true),
      null,
    );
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
