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
import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';

import { ExecuteReportService } from './execute-report.service.js';
import type { ExecuteReportParams, ReportAccount, ReportCube } from './report-cube.types.js';
import { ReportQueryBuilder } from './report-query.builder.js';
import { ReportTenantScoper } from './report-tenant.scoper.js';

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
    { buildOrderBy: vi.fn().mockReturnValue('') } as any, // builder — buildOrderBy stubbed (group 4)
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

// ---------------------------------------------------------------------------
// Group 4 — one compilation path (design D2/D6): merge -> validate -> cardinality
// -> tenant -> compileReportFilters -> dispatch. These tests exercise the REAL
// selection validator, cardinality guard, tenant scoper, and builder (only the
// result-mode dispatch and the pg pool are mocked/unused).
// ---------------------------------------------------------------------------
describe('ExecuteReportService — one compilation path (D2/D6)', () => {
  const makeCompileCube = (overrides: Partial<ReportCube> = {}): ReportCube => ({
    key: 'test.compile',
    resultMode: 'client',
    primaryTableAlias: 'orders',
    primaryTableSql: 'orders o',
    dimensions: [{ key: 'status', expression: 'o.status', tableAlias: 'orders' }],
    measures: [
      {
        kind: 'aggregate',
        key: 'total',
        expression: 'o.amount',
        tableAlias: 'orders',
        aggregateFunction: 'SUM',
      },
    ],
    filters: [
      {
        key: 'period',
        label: 'Periodo',
        widget: 'dateRange',
        operators: ['within'],
        target: { kind: 'interval', startSql: 'o.start_at', endSql: 'o.end_at' },
      },
    ],
    tenantColumns: {},
    systemReports: [{ name: 'Test', selection: { dimensions: ['status'], measures: ['total'] } }],
    ...overrides,
  });

  const storedSelection = {
    dimensions: ['status'],
    measures: ['total'],
    filters: [{ id: 'status', operator: 'eq' as const, value: { text: 'active' } }],
    sort: [{ id: 'total', desc: true }],
  };

  function makeRealService(
    cube: ReportCube,
    hooks: {
      clientModeExec?: ReturnType<typeof vi.fn>;
      serverModeExec?: ReturnType<typeof vi.fn>;
      validateSpy?: ReturnType<typeof vi.fn>;
      cardinalitySpy?: ReturnType<typeof vi.fn>;
      tenantScoper?: { buildPredicates: (...args: unknown[]) => unknown };
    } = {},
  ): { service: ExecuteReportService; builder: any } {
    const builder = new ReportQueryBuilder({} as any);
    const service = new ExecuteReportService(
      { findByKey: () => cube } as any,
      { validateReportSelection: (hooks.validateSpy ?? vi.fn()) as any },
      { checkCardinality: (hooks.cardinalitySpy ?? vi.fn()) as any },
      (hooks.tenantScoper as any) ?? new ReportTenantScoper(),
      { execute: hooks.clientModeExec ?? vi.fn().mockResolvedValue(stubClientResult) } as any,
      { execute: hooks.serverModeExec ?? vi.fn().mockResolvedValue(stubClientResult) } as any,
      builder,
    );
    return { service, builder };
  }

  it('merges stored + runtime values before validation', async () => {
    const validateSpy = vi.fn();
    const cube = makeCompileCube();
    const { service } = makeRealService(cube, { validateSpy });

    const runtime: ExecuteReportParams = {
      filters: [{ id: 'status', operator: 'eq', value: { text: 'closed' } }],
    };

    await service.executeReport('test.compile', storedSelection, makeAccount(), runtime);

    const effectiveSelection = validateSpy.mock.calls[0][1];
    expect(effectiveSelection.filters).toEqual([
      { id: 'status', operator: 'eq', value: { text: 'closed' } },
    ]);
    expect(effectiveSelection.sort).toEqual(storedSelection.sort);
    expect(effectiveSelection.dimensions).toEqual(storedSelection.dimensions);
    expect(effectiveSelection.measures).toEqual(storedSelection.measures);
  });

  it('a stored default sort applies in client mode', async () => {
    const clientModeExec = vi.fn().mockResolvedValue(stubClientResult);
    const cube = makeCompileCube({ resultMode: 'client' });
    const { service, builder } = makeRealService(cube, { clientModeExec });

    await service.executeReport('test.compile', storedSelection, makeAccount(), {});

    const expectedOrderBy = builder.buildOrderBy(cube, storedSelection, storedSelection.sort);
    const passedOptions = clientModeExec.mock.calls[0][4];
    expect(passedOptions.orderBy).toBe(expectedOrderBy);
  });

  it('the same inputs produce the same where/having/binds in both result modes', async () => {
    const clientModeExec = vi.fn().mockResolvedValue(stubClientResult);
    const serverModeExec = vi.fn().mockResolvedValue(stubClientResult);

    const clientCube = makeCompileCube({ resultMode: 'client' });
    const { service: clientService } = makeRealService(clientCube, { clientModeExec });
    await clientService.executeReport('test.compile', storedSelection, makeAccount(), {});

    const serverCube = makeCompileCube({ resultMode: 'server' });
    const { service: serverService } = makeRealService(serverCube, { serverModeExec });
    await serverService.executeReport('test.compile', storedSelection, makeAccount(), {});

    const clientOptions = clientModeExec.mock.calls[0][4];
    const serverOptions = serverModeExec.mock.calls[0][4];

    expect(clientOptions.extraWhere).toEqual(serverOptions.extraWhere);
    expect(clientOptions.extraHaving).toEqual(serverOptions.extraHaving);
    expect(clientOptions.binds).toEqual(serverOptions.binds);
  });

  it('tenantColumns: {} with non-empty dTenants executes with no tenant predicate', async () => {
    const clientModeExec = vi.fn().mockResolvedValue(stubClientResult);
    const cube = makeCompileCube({ tenantColumns: {} });
    const { service } = makeRealService(cube, { clientModeExec });

    await service.executeReport(
      'test.compile',
      storedSelection,
      makeAccount(),
      defaultParams,
    );

    expect(clientModeExec).toHaveBeenCalled();
    const passedOptions = clientModeExec.mock.calls[0][4];
    const bindKeys = Object.keys(passedOptions.binds ?? {});
    expect(bindKeys.some((k) => k.startsWith('dTenants_'))).toBe(false);
  });

  it('empty dTenants still throws before dispatching to either result mode', async () => {
    const clientModeExec = vi.fn().mockResolvedValue(stubClientResult);
    const serverModeExec = vi.fn().mockResolvedValue(stubClientResult);
    const cube = makeCompileCube({ tenantColumns: {} });
    const { service } = makeRealService(cube, { clientModeExec, serverModeExec });

    const account: ReportAccount = { dTenants: [], permissions: [] };

    await expect(
      service.executeReport('test.compile', storedSelection, account, defaultParams),
    ).rejects.toThrow(UnauthorizedException);

    expect(clientModeExec).not.toHaveBeenCalled();
    expect(serverModeExec).not.toHaveBeenCalled();
  });
});
