/**
 * parent.ts — derives a parent task's state from its children.
 *
 * Implements `specs/backlog-task-lifecycle/spec.md` — "Derived parent state" and "Reopening a
 * Done parent". Parent state is NEVER written by hand (design.md decision (d)): it is always
 * recomputed from the children's current statuses, so disagreement between board and reality is
 * impossible by construction.
 *
 * Precedence (highest wins), recursive for grandchildren:
 *   1. any child Blocked                                  -> Blocked
 *   2. any child Queued/In Progress, or a mix of Done/To Do -> In Progress
 *   3. all children Done AND the parent's own PR merged   -> Done
 *   4. all children Done but the parent's own PR NOT merged -> In Progress
 *   5. all children To Do                                 -> To Do
 *
 * "Reopening a Done parent" needs no special case: adding a new To Do child to an all-Done+merged
 * parent turns it into a Done/To-Do MIX, which rule 2 already resolves to In Progress.
 */
import { TASK_STATUS, type TaskStatus } from './types.js';

/**
 * One node in the derivation tree. A leaf child has no `children` (or an empty array) and its
 * `status` is used as-is. A child that is ITSELF a parent (non-empty `children`) is recursively
 * derived first — its own literal `status` is ignored in that case, since it may be stale (it is
 * exactly the field this function exists to keep correct).
 */
export interface ParentDerivationNode {
  status: TaskStatus;
  children?: ParentDerivationNode[];
  /** Only consulted when `children` is non-empty (this node is itself a parent). */
  ownPrMerged?: boolean;
}

function effectiveStatus(node: ParentDerivationNode): TaskStatus {
  if (node.children && node.children.length > 0) {
    const derived = deriveParentStatus(node.children, node.ownPrMerged ?? false);
    // `derived` is only null for an empty children array, which the guard above already excludes.
    return derived ?? node.status;
  }
  return node.status;
}

/**
 * Derives a parent's state from its children plus whether the parent's own PR has merged.
 * Returns `null` for an empty children list — there is nothing to derive from, so the caller
 * keeps whatever status the task otherwise has (it is not actually acting as a parent).
 */
export function deriveParentStatus(
  children: ParentDerivationNode[],
  ownPrMerged: boolean,
): TaskStatus | null {
  if (children.length === 0) {
    return null;
  }

  const statuses = children.map(effectiveStatus);

  // An unreadable child status is missing information, not a state: deriving from it would let a
  // failed `task view` parse silently move a parent (the "all To Do" branch below is where an
  // Unknown would otherwise land). `null` keeps the parent exactly where it is.
  if (statuses.some((status) => status === TASK_STATUS.UNKNOWN)) {
    return null;
  }

  if (statuses.some((status) => status === TASK_STATUS.BLOCKED)) {
    return TASK_STATUS.BLOCKED;
  }

  const anyActive = statuses.some(
    (status) => status === TASK_STATUS.QUEUED || status === TASK_STATUS.IN_PROGRESS,
  );
  if (anyActive) {
    return TASK_STATUS.IN_PROGRESS;
  }

  const allDone = statuses.every((status) => status === TASK_STATUS.DONE);
  if (allDone) {
    return ownPrMerged ? TASK_STATUS.DONE : TASK_STATUS.IN_PROGRESS;
  }

  const hasDone = statuses.some((status) => status === TASK_STATUS.DONE);
  if (hasDone) {
    // Not all Done (checked above) but at least one is: a Done/To-Do mix -> In Progress.
    return TASK_STATUS.IN_PROGRESS;
  }

  // Only To Do statuses remain by elimination.
  return TASK_STATUS.TO_DO;
}
