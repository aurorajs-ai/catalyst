import {
  computeCampaignProgress,
  computeUserAssignmentCounts,
  derivePlannerDropOutcome,
  filterAccountsByQuery,
  filterPositionsByQueryAndCenters,
  POOL_CONTAINER_ID,
  type PlannerAccount,
  type PlannerPosition,
} from './planner.derive';

function account(id: string, name: string, surname: string): PlannerAccount {
  return { id, name, surname };
}

function position(
  id: string,
  overrides: Partial<PlannerPosition> = {},
): PlannerPosition {
  return {
    id,
    code: `POS-${id}`,
    batch: 'B1',
    productName: null,
    productReference: null,
    productionOrderHeaderId: 'header-1',
    productionCenterId: 'center-1',
    accountIds: [],
    ...overrides,
  };
}

describe('filterAccountsByQuery', () => {
  const accounts = [account('1', 'Jane', 'Doe'), account('2', 'John', 'Smith')];

  it('should return all accounts when the query is empty', () => {
    expect(filterAccountsByQuery(accounts, '')).toEqual(accounts);
  });

  it('should filter case-insensitively by name+surname', () => {
    expect(filterAccountsByQuery(accounts, 'jane')).toEqual([accounts[0]]);
    expect(filterAccountsByQuery(accounts, 'SMITH')).toEqual([accounts[1]]);
  });

  it('should return an empty array when nothing matches', () => {
    expect(filterAccountsByQuery(accounts, 'nobody')).toEqual([]);
  });
});

describe('filterPositionsByQueryAndCenters', () => {
  const positions = [
    position('a', { code: 'A1', batch: 'BATCH-1', productionCenterId: 'center-1' }),
    position('b', { code: 'B2', batch: 'BATCH-2', productionCenterId: 'center-2' }),
  ];

  it('should return all positions when no filters are active', () => {
    expect(filterPositionsByQueryAndCenters(positions, '', new Set())).toEqual(positions);
  });

  it('should filter by selected center ids', () => {
    expect(filterPositionsByQueryAndCenters(positions, '', new Set(['center-2']))).toEqual([
      positions[1],
    ]);
  });

  it('should filter by a text query matching code or batch', () => {
    expect(filterPositionsByQueryAndCenters(positions, 'batch-1', new Set())).toEqual([
      positions[0],
    ]);
  });

  it('should filter by a text query matching the product name or reference', () => {
    const withProducts = [
      position('a', { productName: 'Carbonato Calcico GR', productReference: '20 MESH' }),
      position('b', { productName: 'Silisol HD', productReference: '30 MESH' }),
    ];
    expect(filterPositionsByQueryAndCenters(withProducts, 'calcico', new Set())).toEqual([
      withProducts[0],
    ]);
    expect(filterPositionsByQueryAndCenters(withProducts, '30 mesh', new Set())).toEqual([
      withProducts[1],
    ]);
  });

  it('should combine center and text filters', () => {
    expect(
      filterPositionsByQueryAndCenters(positions, 'b2', new Set(['center-2'])),
    ).toEqual([positions[1]]);
    expect(
      filterPositionsByQueryAndCenters(positions, 'b2', new Set(['center-1'])),
    ).toEqual([]);
  });
});

describe('computeUserAssignmentCounts', () => {
  it('should count how many positions each account is assigned to', () => {
    const positions = [
      position('a', { accountIds: ['u1', 'u2'] }),
      position('b', { accountIds: ['u1'] }),
    ];
    const counts = computeUserAssignmentCounts(positions);
    expect(counts.get('u1')).toBe(2);
    expect(counts.get('u2')).toBe(1);
    expect(counts.has('u3')).toBe(false);
  });

  it('should return an empty map when no positions have assignments', () => {
    expect(computeUserAssignmentCounts([position('a')]).size).toBe(0);
  });
});

describe('computeCampaignProgress', () => {
  it('should compute a rounded percentage', () => {
    expect(computeCampaignProgress(500, 1000)).toBe(50);
    expect(computeCampaignProgress(333, 1000)).toBe(33);
  });

  it('should return 0 when target is missing or zero (÷0 guard)', () => {
    expect(computeCampaignProgress(500, 0)).toBe(0);
    expect(computeCampaignProgress(500, null)).toBe(0);
    expect(computeCampaignProgress(500, undefined)).toBe(0);
  });

  it('should default processed to 0 when missing', () => {
    expect(computeCampaignProgress(null, 1000)).toBe(0);
  });

  it('should cap at 100 even if processed exceeds target', () => {
    expect(computeCampaignProgress(1500, 1000)).toBe(100);
  });
});

describe('derivePlannerDropOutcome', () => {
  const accountId = 'acc-1';

  it('should be a no-op when dropped on the same container', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: 'pos-1',
        toContainerId: 'pos-1',
        accountId,
        targetAssignedAccountIds: [],
      }),
    ).toEqual({ kind: 'noop' });
  });

  it('should assign when dragged from the pool to a position card', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: POOL_CONTAINER_ID,
        toContainerId: 'pos-1',
        accountId,
        targetAssignedAccountIds: [],
      }),
    ).toEqual({ kind: 'assign', productionOrderPositionId: 'pos-1', accountId });
  });

  it('should report already-assigned instead of duplicating (pool -> card)', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: POOL_CONTAINER_ID,
        toContainerId: 'pos-1',
        accountId,
        targetAssignedAccountIds: [accountId],
      }),
    ).toEqual({ kind: 'already-assigned' });
  });

  it('should unassign when dragged from a card back to the pool', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: 'pos-1',
        toContainerId: POOL_CONTAINER_ID,
        accountId,
        targetAssignedAccountIds: [],
      }),
    ).toEqual({ kind: 'unassign', productionOrderPositionId: 'pos-1', accountId });
  });

  it('should move when dragged from one card to another', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: 'pos-1',
        toContainerId: 'pos-2',
        accountId,
        targetAssignedAccountIds: [],
      }),
    ).toEqual({
      kind: 'move',
      fromProductionOrderPositionId: 'pos-1',
      toProductionOrderPositionId: 'pos-2',
      accountId,
    });
  });

  it('should report already-assigned instead of moving into a duplicate (card -> card)', () => {
    expect(
      derivePlannerDropOutcome({
        fromContainerId: 'pos-1',
        toContainerId: 'pos-2',
        accountId,
        targetAssignedAccountIds: [accountId],
      }),
    ).toEqual({ kind: 'already-assigned' });
  });
});
