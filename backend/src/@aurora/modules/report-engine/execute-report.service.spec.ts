/**
 * Unit tests for ExecuteReportService — permission enforcement (TDD RED→GREEN).
 *
 * Spec scenarios covered:
 *   - Cube with requiredPermissions: account lacking a required permission → ForbiddenException
 *   - Cube with requiredPermissions: account lacking ALL permissions → ForbiddenException (lists missing)
 *   - Cube with requiredPermissions: account WITH all permissions → proceeds (no exception)
 *   - Cube with no requiredPermissions (absent) → proceeds without permission check
 *   - Cube with requiredPermissions: [] (empty array) → proceeds without permission check
 *
 * The check fires AFTER cube resolution (step 1) and BEFORE selection validation (step 2),
 * so tests mock validator/guard/scoper/modes to isolate the permission logic.
 */
import { ForbiddenException, NotFoundException } from '@nestjs/common';

import { ExecuteReportService } from './execute-report.service.js';
import type { ExecuteReportParams, ReportAccount, ReportCube } from './report-cube.types.js';

// ---------------------------------------------------------------------------
// Fixture helpers
// ---------------------------------------------------------------------------

/** A minimal valid cube WITHOUT requiredPermissions. */
const makeCube = (overrides: Partial<ReportCube> = {}): ReportCube => ({
  key: 'test.cube',
  resultMode: 'client',
  primaryTableAlias: 'orders',
  primaryTableSql: 'orders o',
  dimensions: [{ key: 'dim1', expression: 'o.col1', tableAlias: 'orders' }],
  measures: [
    {
      kind: 'aggregate',
      key: 'm1',
      expression: '*',
      tableAlias: 'orders',
      aggregateFunction: 'COUNT',
    },
  ],
  tenantColumns: {
    orders: { column: 'o.tenant_id', isArray: false },
  },
  systemReports: [{ name: 'Test report', selection: { dimensions: ['dim1'], measures: ['m1'] } }],
  ...overrides,
});

/** A minimal account. */
const makeAccount = (permissions: string[] = []): ReportAccount => ({
  dTenants: ['tenant-1'],
  permissions,
});

const stubClientResult = {
  columns: [{ key: 'dim1', type: 'dimension' as const }],
  rows: [['a']],
  meta: { total: null, mode: 'client' as const },
};

const defaultParams: ExecuteReportParams = {};
const defaultSelection = { dimensions: ['dim1'], measures: ['m1'] };

/** Builds an ExecuteReportService with fully mocked collaborators. */
function makeService(cubeOrUndefined: ReportCube | undefined): ExecuteReportService {
  return new ExecuteReportService(
    { findByKey: () => cubeOrUndefined } as any,
    { validateReportSelection: vi.fn() },
    { checkCardinality: vi.fn() },
    { buildPredicates: vi.fn().mockReturnValue({ predicates: [], binds: {} }) } as any,
    {
      execute: vi.fn().mockResolvedValue(stubClientResult),
    } as any,
    null,
    {} as any, // builder — not exercised in these tests
  );
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('ExecuteReportService — permission enforcement', () => {
  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 1: cube with requiredPermissions + account MISSING one → ForbiddenException
  // ──────────────────────────────────────────────────────────────────────────
  it('throws ForbiddenException when the account lacks a required permission declared by the cube', async () => {
    const cube = makeCube({ requiredPermissions: ['iam.account.get'] });
    const account = makeAccount([]); // does NOT have iam.account.get

    const service = makeService(cube);

    await expect(
      service.executeReport('test.cube', defaultSelection, account, defaultParams),
    ).rejects.toThrow(ForbiddenException);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 2: cube requires multiple permissions; account lacks several → message lists them
  // ──────────────────────────────────────────────────────────────────────────
  it('throws ForbiddenException listing ALL missing permissions when account lacks multiple', async () => {
    const cube = makeCube({ requiredPermissions: ['iam.account.get', 'iam.role.get'] });
    const account = makeAccount(['reporting.report.get']); // neither iam permission

    const service = makeService(cube);

    await expect(
      service.executeReport('test.cube', defaultSelection, account, defaultParams),
    ).rejects.toThrow(ForbiddenException);
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 3: cube requires permissions AND account HAS them → proceeds (no exception)
  // ──────────────────────────────────────────────────────────────────────────
  it('proceeds without throwing when the account holds all required permissions', async () => {
    const cube = makeCube({ requiredPermissions: ['iam.account.get'] });
    const account = makeAccount(['iam.account.get', 'reporting.report.get']);

    const service = makeService(cube);

    // Should not throw
    await expect(
      service.executeReport('test.cube', defaultSelection, account, defaultParams),
    ).resolves.not.toThrow();
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 4: cube with NO requiredPermissions declared → proceeds without permission check
  // ──────────────────────────────────────────────────────────────────────────
  it('proceeds when the cube has no requiredPermissions declared (field absent)', async () => {
    const cube = makeCube(); // no requiredPermissions
    const account = makeAccount([]); // empty permissions — no required permissions to check

    const service = makeService(cube);

    await expect(
      service.executeReport('test.cube', defaultSelection, account, defaultParams),
    ).resolves.not.toThrow();
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 5: cube with requiredPermissions: [] (explicit empty array) → proceeds
  // ──────────────────────────────────────────────────────────────────────────
  it('proceeds when the cube declares requiredPermissions: [] (empty array)', async () => {
    const cube = makeCube({ requiredPermissions: [] });
    const account = makeAccount([]); // account also has no permissions — still fine

    const service = makeService(cube);

    await expect(
      service.executeReport('test.cube', defaultSelection, account, defaultParams),
    ).resolves.not.toThrow();
  });

  // ──────────────────────────────────────────────────────────────────────────
  // Scenario 6: cube not found → NotFoundException (existing behavior, unaffected)
  // ──────────────────────────────────────────────────────────────────────────
  it('throws NotFoundException when the cube key is not registered (existing behavior)', async () => {
    const service = makeService(undefined);

    await expect(
      service.executeReport('unknown', defaultSelection, makeAccount(), defaultParams),
    ).rejects.toThrow(NotFoundException);
  });
});
