/** Sentinel id for the CDK drop-list holding the unassigned operator pool. */
export const POOL_CONTAINER_ID = '__planner-pool__';

export interface PlannerAccount {
  id: string;
  name: string | null;
  surname: string | null;
}

export interface PlannerPosition {
  id: string;
  code: string | null;
  batch: string | null;
  productName: string | null;
  productReference: string | null;
  productionOrderHeaderId: string;
  productionCenterId: string;
  accountIds: string[];
}

/**
 * Case-insensitive filter by operator full name (name + surname). Generic over
 * `T extends PlannerAccount` so callers passing a richer shape (e.g. the
 * `PlannerOperatorAccount` DTO with username/email) get it back unnarrowed.
 */
export function filterAccountsByQuery<T extends PlannerAccount>(accounts: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return accounts;
  return accounts.filter((a) => `${a.name ?? ''} ${a.surname ?? ''}`.toLowerCase().includes(q));
}

/**
 * Filters positions by production center (multi-select) and free-text
 * search over code, batch, product name and product reference. Generic over `T extends PlannerPosition` for the same
 * reason as {@link filterAccountsByQuery}.
 */
export function filterPositionsByQueryAndCenters<T extends PlannerPosition>(
  positions: T[],
  query: string,
  centerIds: ReadonlySet<string>,
): T[] {
  let result = positions;

  if (centerIds.size > 0) {
    result = result.filter((p) => centerIds.has(p.productionCenterId));
  }

  const q = query.trim().toLowerCase();
  if (q) {
    result = result.filter((p) =>
      [p.code, p.batch, p.productName, p.productReference].some((value) =>
        (value ?? '').toLowerCase().includes(q),
      ),
    );
  }

  return result;
}

/** Map accountId -> number of positions it is currently assigned to (for the pool badge). */
export function computeUserAssignmentCounts(positions: PlannerPosition[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const position of positions) {
    for (const accountId of position.accountIds) {
      counts.set(accountId, (counts.get(accountId) ?? 0) + 1);
    }
  }
  return counts;
}

/** Rounded percentage processed/target, guarded against ÷0 and capped at 100. */
export function computeCampaignProgress(
  processed: number | null | undefined,
  target: number | null | undefined,
): number {
  if (!target) return 0;
  const pct = Math.round(((processed ?? 0) / target) * 100);
  return Math.min(pct, 100);
}

export type PlannerDropOutcome =
  | { kind: 'noop' }
  | { kind: 'already-assigned' }
  | { kind: 'assign'; productionOrderPositionId: string; accountId: string }
  | { kind: 'unassign'; productionOrderPositionId: string; accountId: string }
  | {
      kind: 'move';
      fromProductionOrderPositionId: string;
      toProductionOrderPositionId: string;
      accountId: string;
    };

/**
 * Pure decision for the planner's 3 drag-and-drop cases (pool<->card, card<->card),
 * factored out of the CDK event handler so the branching + duplicate-guard logic is
 * unit-testable without Angular CDK. `targetAssignedAccountIds` are the account ids
 * already assigned to the DESTINATION container (only relevant for assign/move).
 */
export function derivePlannerDropOutcome(params: {
  fromContainerId: string;
  toContainerId: string;
  accountId: string;
  targetAssignedAccountIds: string[];
}): PlannerDropOutcome {
  const { fromContainerId, toContainerId, accountId, targetAssignedAccountIds } = params;

  if (fromContainerId === toContainerId) return { kind: 'noop' };

  const fromPool = fromContainerId === POOL_CONTAINER_ID;
  const toPool = toContainerId === POOL_CONTAINER_ID;
  const alreadyAssigned = targetAssignedAccountIds.includes(accountId);

  if (toPool) {
    // card -> pool: unassign (fromPool -> pool is impossible since fromContainerId !== toContainerId)
    return { kind: 'unassign', productionOrderPositionId: fromContainerId, accountId };
  }

  if (alreadyAssigned) return { kind: 'already-assigned' };

  if (fromPool) {
    return { kind: 'assign', productionOrderPositionId: toContainerId, accountId };
  }

  return {
    kind: 'move',
    fromProductionOrderPositionId: fromContainerId,
    toProductionOrderPositionId: toContainerId,
    accountId,
  };
}
