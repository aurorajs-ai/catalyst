/**
 * parent.ts — derives a parent task's state from its children.
 *
 * Implements `specs/backlog-task-lifecycle/spec.md` — "Derived parent state" and "Reopening a
 * Done parent". Parent state is NEVER written by hand (design.md decision (d)): it is always
 * recomputed from the children's current statuses, so disagreement between board and reality is
 * impossible by construction.
 *
 * Precedence (highest wins), recursive for grandchildren:
 *   1. any child Blocked                                    -> Blocked
 *   2. any child Queued/In Progress, or a mix of Done/To Do -> In Progress
 *   3. all children Done AND the parent's own PR merged     -> Done
 *   4. all children Done, PR NOT merged, parent tier:complex,
 *      never yet attempted (AU-8)                           -> Queued (one automated close attempt)
 *   5. all children Done, PR NOT merged, parent tier:complex,
 *      already attempted at least once (AU-8)                -> null (defer to whoever owns it now)
 *   6. all children Done, PR NOT merged, any other tier      -> In Progress (pre-AU-8 behavior)
 *   7. all children To Do                                    -> To Do
 *
 * "Reopening a Done parent" needs no special case: adding a new To Do child to an all-Done+merged
 * parent turns it into a Done/To-Do MIX, which rule 2 already resolves to In Progress.
 *
 * Rules 4/5 (AU-8, 2026-09-08, decision "Option B" — "intento de cierre del padre"): a Complex
 * task's own work is the decomposition plus, once every subtask has merged into `task/<parentId>`,
 * a FINAL close — running the change's verification gates over that accumulated diff and opening
 * the PR to `main` (see `prompt.ts`'s `buildParentCloseAttemptPrompt`, `dispatch.ts`'s wiring, and
 * this skill's own precedence-table entry in `.claude/skills/catalyst-backlog/SKILL.md`). Before
 * this, a Complex parent whose children all finished had NOTHING that ever dispatched it again —
 * rule 6 (the old rule 4) parks it at `In Progress` forever, waiting on a human who has no
 * automated path to finish it. The reconciler now enqueues it once instead, but "encola... UNA vez"
 * is the load-bearing part: without `closeAttempted`, a maintenance pass every few minutes would
 * see the SAME "all Done, not merged" children on every single pass and re-derive `Queued` even
 * while a close attempt is already running (clobbering `In Progress`) or already failed a gate
 * (clobbering a human-facing `Blocked`) — burning a frontier slot, or worse, silently discarding a
 * `Blocked` review nobody asked to be cleared. `closeAttempted` is `true` the instant rule 4 first
 * ENQUEUES the parent (`maintenance.ts`'s `recomputeParent` writes a durable marker —
 * `fs.markCloseAttemptEnqueued` — the same instant it writes `Queued`) and stays `true` forever
 * after, so rule 5 answers `null` — "not my decision any more" — for every pass from then on.
 *
 * That marker is durable from ENQUEUE time on purpose, not from the moment a worker actually
 * starts (AU-8 defect 3, HIGH, 2026-09-08 — measured against AU-8 itself): `task.attempts > 0` (a
 * count of `intento-N` directories) used to be this signal, and `beginAttempt` creates that
 * directory LATE — after every guard, after `provisionSlot`, after `prepareSlot`, after
 * `buildLaunch` — so a guard block (no declared `Test command:`), an abort before the worker
 * starts, a reconciler crash between taking the slot and `beginAttempt`, or the narrow window
 * between releasing the single-flight lock and `beginAttempt` all left `attempts` at `0` forever.
 * The SAME "all Done, not merged" children then re-derived `Queued` on every later pass — a new
 * `Blocked` comment every few minutes, forever, even though rule 4 HAD already fired once. The
 * enqueue-time marker is set before any of those four can run, closing all of them at once.
 *
 * A retry after a `Blocked` release (section 10 of the skill) is a person moving the task back to
 * `Queued` by hand, which this function was never asked about and therefore never fights.
 */
import { TASK_STATUS, TIER, type TaskStatus, type Tier } from './types.js';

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
  /**
   * This node's OWN tier — only consulted when `children` is non-empty. `undefined` (the default
   * for a caller that predates AU-8) behaves exactly like any non-`complex` tier: rule 6, never
   * rule 4/5. See `deriveParentStatus`'s own doc comment.
   */
  tier?: Tier;
  /**
   * Whether THIS node has already been dispatched for a close attempt at least once. Only
   * consulted when `children` is non-empty and `tier` is `complex`; ignored (and effectively
   * `false`) otherwise. See `deriveParentStatus`'s own doc comment for why this — and not the
   * node's own `status` — is the "exactly once" signal.
   */
  closeAttempted?: boolean;
}

/**
 * A node's REAL status for the purpose of deriving one of its ancestors: for a leaf (no children)
 * this is just its own literal `status`, but for a node that is ITSELF a parent, its literal
 * `status` field is exactly what THIS function keeps correct elsewhere — so it is recomputed here,
 * recursively, rather than trusted at face value.
 *
 * Exported (defect 11, 2026-09-08): `prompt.ts`'s `isParentCloseAttempt` used to answer "is this
 * child done" by reading its LITERAL board `.status` instead of calling this — two independent
 * answers to the same question, the same shape AU-4.1 measured for a task's base branch
 * (`guards.ts`'s `resolveTaskBase`, now the ONE place that question is answered). A caller that
 * needs to know whether dispatching a Complex parent right now IS its automated close attempt must
 * use THIS function for every child, not the board's possibly-not-yet-written-back literal status.
 */
export function effectiveStatus(node: ParentDerivationNode): TaskStatus {
  if (node.children && node.children.length > 0) {
    const derived = deriveParentStatus(
      node.children,
      node.ownPrMerged ?? false,
      node.tier,
      node.closeAttempted ?? false,
    );
    // `derived` is only null for an empty children array (excluded by the guard above) or for
    // rule 5 below (an already-attempted Complex parent) — either way the caller keeps whatever
    // status this node otherwise carries.
    return derived ?? node.status;
  }
  return node.status;
}

/**
 * Derives a parent's state from its children, whether the parent's own PR has merged, its own
 * tier, and whether it has already been dispatched for a close attempt before. Returns `null`
 * when there is nothing to derive (an empty children list) OR when a Complex parent's close
 * attempt has already been recorded and every child is still Done with no merge yet — in BOTH
 * cases the caller keeps whatever status the task otherwise has, because either there is nothing
 * to say (not actually acting as a parent) or something else already owns the answer (the running
 * attempt, a human reviewing its `Blocked` report, or a re-queued retry).
 *
 * `tier` and `closeAttempted` are optional and default to "not Complex" / "never attempted" — a
 * caller that predates AU-8, or one deriving a non-Complex parent, gets EXACTLY the pre-AU-8
 * behavior (rule 6: park at `In Progress` until a human closes it by hand).
 */
export function deriveParentStatus(
  children: ParentDerivationNode[],
  ownPrMerged: boolean,
  tier?: Tier,
  closeAttempted = false,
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
    if (ownPrMerged) {
      return TASK_STATUS.DONE;
    }
    if (tier !== TIER.COMPLEX) {
      return TASK_STATUS.IN_PROGRESS; // rule 6 — unaffected by AU-8, unchanged from before it.
    }
    // tier:complex, PR not merged: rule 4 the first time, rule 5 every time after.
    return closeAttempted ? null : TASK_STATUS.QUEUED;
  }

  const hasDone = statuses.some((status) => status === TASK_STATUS.DONE);
  if (hasDone) {
    // Not all Done (checked above) but at least one is: a Done/To-Do mix -> In Progress.
    return TASK_STATUS.IN_PROGRESS;
  }

  // Only To Do statuses remain by elimination.
  return TASK_STATUS.TO_DO;
}
