/**
 * Unit tests for ReportingGetReportingCatalogReportHandler.
 *
 * Wire contract: the handler returns a FLAT ReportingReport[] matching the SDL
 * (`reportingGetReportingCatalogReport: [ReportingReport]!`). Category grouping
 * and the favorites section are done CLIENT-SIDE in the catalog component.
 *
 * Spec scenarios covered:
 *   - "Account without reporting permission receives empty catalog"
 *   - "Account only sees reports within their tenant scope"
 *   - "Account-scoped reports are visible only to their owner"
 *   - "Response is a flat list of reports (NOT grouped) — guards the SDL contract"
 *   - "favoriteIds=[account.id] on favorited reports, [] on the rest" (Change 4)
 *   - "favoriteIds=[] on all reports when account has no favorites" (Change 4)
 */
import { Test } from '@nestjs/testing';

import { ReportingGetReportingCatalogReportHandler } from './reporting-get-reporting-catalog-report.handler.js';

// ──────────────────────────────────────────────────────────────────────────────
// Minimal stubs
// ──────────────────────────────────────────────────────────────────────────────

const makeReport = (
  overrides: Partial<{
    id: string;
    definitionKey: string;
    name: string;
    categoryId: string | null;
    category: { id: string; name: string; color: string } | null;
    tenantId: string | null;
    isSystem: boolean;
    accountId: string | null;
    visibility: string;
    lastRunAt: string | null;
    lastRowCount: number | null;
    selection: object;
    description: string | null;
    owner: string | null;
    updateFrequency: string | null;
  }> = {},
) => ({
  id: 'report-uuid-1',
  definitionKey: 'reporting.pilot',
  name: 'Pilot Report',
  categoryId: 'cat-uuid-default',
  category: { id: 'cat-uuid-default', name: 'Finance', color: '#6366f1' },
  tenantId: 'tenant-A',
  isSystem: true,
  accountId: null,
  visibility: 'public',
  lastRunAt: null,
  lastRowCount: null,
  selection: { dimensions: [], measures: [] },
  description: null,
  owner: null,
  updateFrequency: null,
  ...overrides,
});

const makeAccount = (
  overrides: Partial<{
    id: string;
    dTenants: string[];
    dPermissions: { all: string[] };
  }> = {},
) => ({
  id: 'account-uuid-1',
  dTenants: ['tenant-A'],
  // Uses the seeded CRUD permission (custom per-op strings are not seeded by catalyst generate)
  dPermissions: { all: ['reporting.report.get'] },
  ...overrides,
});

describe('ReportingGetReportingCatalogReportHandler', () => {
  let handler: ReportingGetReportingCatalogReportHandler;

  const mockGetReportsService = { main: vi.fn() };
  const mockGetFavoritesService = { main: vi.fn() };

  // Default registry stub: no cubes registered — no cube-level permission restrictions.
  const mockReportRegistry = { findByKey: vi.fn().mockReturnValue(undefined) };

  beforeEach(async () => {
    vi.clearAllMocks();
    // Default: favorites service returns empty — overridden per scenario as needed.
    mockGetFavoritesService.main.mockResolvedValue([]);
    // Default: registry returns undefined for all keys — no restrictions.
    mockReportRegistry.findByKey.mockReturnValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingGetReportingCatalogReportHandler,
        {
          provide: 'REPORTING_GET_REPORTS_SERVICE',
          useValue: mockGetReportsService,
        },
        {
          provide: 'REPORTING_GET_REPORT_FAVORITES_SERVICE',
          useValue: mockGetFavoritesService,
        },
        {
          provide: 'REPORT_REGISTRY',
          useValue: mockReportRegistry,
        },
      ],
    }).compile();

    handler = moduleRef.get(ReportingGetReportingCatalogReportHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: Account without reporting permission receives empty catalog
  // ────────────────────────────────────────────────────────────────────────
  it('returns empty list when account lacks reporting permission', async () => {
    const account = makeAccount({
      dPermissions: { all: [] }, // no reporting permission
    });

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(result).toEqual([]);
    expect(mockGetReportsService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: Account only sees reports within their tenant scope
  // ────────────────────────────────────────────────────────────────────────
  it('filters reports to those matching account.dTenants (null tenant = global)', async () => {
    const account = makeAccount({ dTenants: ['tenant-A'] });

    const reportTenantA = makeReport({
      id: 'r-a',
      tenantId: 'tenant-A',
      categoryId: 'cat-finance',
      category: { id: 'cat-finance', name: 'Finance', color: '#6366f1' },
    });
    const reportTenantB = makeReport({
      id: 'r-b',
      tenantId: 'tenant-B',
      categoryId: 'cat-hr',
      category: { id: 'cat-hr', name: 'HR', color: '#f97316' },
    });
    const reportNullTenant = makeReport({
      id: 'r-null',
      tenantId: null,
      isSystem: true,
      categoryId: 'cat-ops',
      category: { id: 'cat-ops', name: 'Ops', color: '#71717a' },
    });

    mockGetReportsService.main.mockResolvedValue([reportTenantA, reportTenantB, reportNullTenant]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const ids = result.map((r: any) => r.id);
    expect(ids).toContain('r-a');
    expect(ids).not.toContain('r-b');
    // null tenantId system report is included (global)
    expect(ids).toContain('r-null');
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: Account-scoped reports are visible only to their owner
  // ────────────────────────────────────────────────────────────────────────
  it('hides account-scoped reports owned by a different account', async () => {
    const account = makeAccount({ id: 'me', dTenants: ['tenant-A'] });

    const mine = makeReport({
      id: 'mine',
      isSystem: false,
      accountId: 'me',
      tenantId: 'tenant-A',
    });
    const someoneElses = makeReport({
      id: 'theirs',
      isSystem: false,
      accountId: 'other',
      tenantId: 'tenant-A',
    });
    const system = makeReport({ id: 'sys', isSystem: true, accountId: null, tenantId: 'tenant-A' });

    mockGetReportsService.main.mockResolvedValue([mine, someoneElses, system]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const ids = result.map((r: any) => r.id);
    expect(ids).toContain('mine'); // own account-scoped report
    expect(ids).toContain('sys'); // system report visible to all
    expect(ids).not.toContain('theirs'); // another account's private report
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4: Response is a FLAT list of reports (NOT grouped).
  // This guards the SDL contract `[ReportingReport]!` — a regression to the old
  // CatalogGroup[] shape would make result[i].id undefined and fail here (and
  // GraphQL would throw "Cannot return null for non-nullable field id").
  // ────────────────────────────────────────────────────────────────────────
  it('returns a flat ReportingReport[] with top-level id (not a grouped shape)', async () => {
    const account = makeAccount();
    const r1 = makeReport({
      id: 'r1',
      tenantId: 'tenant-A',
      categoryId: 'cat-finance',
      category: { id: 'cat-finance', name: 'Finance', color: '#6366f1' },
    });
    const r2 = makeReport({
      id: 'r2',
      tenantId: 'tenant-A',
      categoryId: 'cat-hr',
      category: { id: 'cat-hr', name: 'HR', color: '#f97316' },
    });

    mockGetReportsService.main.mockResolvedValue([r1, r2]);
    mockGetFavoritesService.main.mockResolvedValue([]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(Array.isArray(result)).toBe(true);
    expect(result).toHaveLength(2);
    // Every element is a report with a top-level id — NOT a { group, reports } wrapper.
    for (const r of result as unknown as Array<Record<string, unknown>>) {
      expect(typeof r['id']).toBe('string');
      expect(r).toHaveProperty('definitionKey');
      expect(r).not.toHaveProperty('group');
      expect(r).not.toHaveProperty('reports');
    }
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 5 (Change 4): favoriteIds enrichment via favorites field
  // The SDL ReportingReport has `favorites?: IamAccount[]` (not favoriteIds).
  // The handler sets favorites=[{ id: account.id }] on favorited reports,
  // and favorites=[] on the rest.
  // TDD — RED before the handler re-injects REPORTING_GET_REPORT_FAVORITES_SERVICE.
  // ────────────────────────────────────────────────────────────────────────
  it('sets favorites=[{id:account.id}] on favorited reports and favorites=[] on the rest', async () => {
    const account = makeAccount({ id: 'account-uuid-1', dTenants: ['tenant-A'] });
    const reportA = makeReport({ id: 'report-A', tenantId: 'tenant-A' });
    const reportB = makeReport({ id: 'report-B', tenantId: 'tenant-A' });

    mockGetReportsService.main.mockResolvedValue([reportA, reportB]);
    mockGetFavoritesService.main.mockResolvedValue([
      { reportId: 'report-A', accountId: account.id, isFavorite: true },
    ]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const resultA = (result as any[]).find((r) => r.id === 'report-A');
    const resultB = (result as any[]).find((r) => r.id === 'report-B');

    // Favorited: favorites contains the account as a stub object with at least id
    expect(resultA?.favorites).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: account.id })]),
    );
    // Not favorited: favorites is empty array
    expect(resultB?.favorites).toEqual([]);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 6 (Change 4): All reports get favorites=[] when no favorites
  // ────────────────────────────────────────────────────────────────────────
  it('sets favorites=[] on all reports when the account has no favorites', async () => {
    const account = makeAccount({ id: 'account-uuid-2', dTenants: ['tenant-A'] });
    const reportA = makeReport({ id: 'report-A', tenantId: 'tenant-A' });
    const reportB = makeReport({ id: 'report-B', tenantId: 'tenant-A' });

    mockGetReportsService.main.mockResolvedValue([reportA, reportB]);
    mockGetFavoritesService.main.mockResolvedValue([]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    for (const r of result as unknown as Array<Record<string, unknown>>) {
      expect(r['favorites']).toEqual([]);
    }
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenarios 7–8 (per-report cube-permission filter):
  // The handler injects ReportRegistry and filters out reports whose cube
  // declares requiredPermissions that the account does not hold.
  //
  // Fixture:
  //   - reportA → cube with requiredPermissions: ['x.read']
  //   - reportB → cube with NO requiredPermissions
  //
  // F3 (gate finding, design D12): an "unregistered cube" fixture used to sit here
  // as a THIRD, deliberately-tested case ("kept — no restriction to enforce"). That
  // framed an orphan row as an intentional, supported catalog state. It is not: D12's
  // boot-time cleanup deletes every report row whose cube is unregistered, so a listed
  // row's cube always resolves. Testing "unregistered → kept" no longer belongs here.
  // ────────────────────────────────────────────────────────────────────────
  describe('Cube-level permission filter (ReportRegistry integration)', () => {
    let handlerWithRegistry: ReportingGetReportingCatalogReportHandler;

    const mockRegistryWithPermissions = {
      findByKey: vi.fn(),
    };

    const mockGetReportsServiceForRegistry = { main: vi.fn() };
    const mockGetFavoritesServiceForRegistry = { main: vi.fn() };

    // A → cube requires 'x.read'
    const reportA = makeReport({
      id: 'report-A',
      definitionKey: 'cube.restricted',
      tenantId: 'tenant-A',
    });
    // B → cube has no requiredPermissions
    const reportB = makeReport({
      id: 'report-B',
      definitionKey: 'cube.open',
      tenantId: 'tenant-A',
    });

    beforeEach(async () => {
      vi.clearAllMocks();
      mockGetFavoritesServiceForRegistry.main.mockResolvedValue([]);
      mockGetReportsServiceForRegistry.main.mockResolvedValue([reportA, reportB]);

      // A requires 'x.read', B has no restrictions.
      mockRegistryWithPermissions.findByKey.mockImplementation((key: string) => {
        if (key === 'cube.restricted') return { key, requiredPermissions: ['x.read'] };
        if (key === 'cube.open') return { key }; // no requiredPermissions
        return undefined;
      });

      const moduleRef = await Test.createTestingModule({
        providers: [
          ReportingGetReportingCatalogReportHandler,
          {
            provide: 'REPORTING_GET_REPORTS_SERVICE',
            useValue: mockGetReportsServiceForRegistry,
          },
          {
            provide: 'REPORTING_GET_REPORT_FAVORITES_SERVICE',
            useValue: mockGetFavoritesServiceForRegistry,
          },
          {
            provide: 'REPORT_REGISTRY',
            useValue: mockRegistryWithPermissions,
          },
        ],
      }).compile();

      handlerWithRegistry = moduleRef.get(ReportingGetReportingCatalogReportHandler);
    });

    // Scenario 7: account WITHOUT 'x.read' → sees B and C but NOT A
    it('excludes reports whose cube requires a permission the account does not hold', async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] }); // no 'x.read'

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      const ids = (result as any[]).map((r) => r.id);
      expect(ids).not.toContain('report-A'); // cube requires 'x.read' — excluded
      expect(ids).toContain('report-B'); // cube has no restrictions — included
    });

    // Scenario 8: account WITH 'x.read' → sees all three
    it('includes reports whose cube required permissions the account holds', async () => {
      const account = makeAccount({
        dTenants: ['tenant-A'],
        dPermissions: { all: ['reporting.report.get', 'x.read'] },
      });

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      const ids = (result as any[]).map((r) => r.id);
      expect(ids).toContain('report-A'); // has 'x.read' → permitted
      expect(ids).toContain('report-B');
    });
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 10 (Task 8.3/8.4 — TDD, Drizzle cutover): each report in the
  // response carries category.color and category.name populated from the
  // eager-loaded relation.
  //
  // The catalog handler MUST pass the Aurora Query DSL `relations: { category: true }`
  // node for the `category` relation — GraphQL field selection alone does NOT
  // trigger eager-loading in this codebase. Without it, `r.category` is null
  // and `r.category.color` is undefined; the frontend's color tint never renders.
  // ────────────────────────────────────────────────────────────────────────
  it('each report carries category.color and category.name from the eager-loaded relation', async () => {
    const account = makeAccount({ dTenants: ['tenant-A'] });

    // Reports returned by the service already carry the hydrated category object,
    // simulating what Sequelize returns when the include is passed.
    const reportWithCategory = makeReport({
      id: 'r-cat-1',
      tenantId: 'tenant-A',
      category: undefined, // old string field removed — category is now the relation object
    });
    // Attach the eager-loaded category object as Sequelize would
    const reportWithCategoryHydrated = {
      ...reportWithCategory,
      categoryId: 'cat-uuid-iam',
      category: { id: 'cat-uuid-iam', name: 'IAM', color: '#6366f1' },
    };

    mockGetReportsService.main.mockResolvedValue([reportWithCategoryHydrated]);
    mockGetFavoritesService.main.mockResolvedValue([]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(result).toHaveLength(1);

    // Load-bearing assertion: the service MUST be called with the Aurora Query DSL
    // relations: { category: true } node so the Drizzle engine performs the eager-load.
    // Without this, category comes back null and the frontend's color tint never
    // renders. This assertion genuinely fails if the DSL relations node is removed
    // or reverted to the old Sequelize `include` shape.
    expect(mockGetReportsService.main).toHaveBeenCalledWith(
      undefined,
      expect.objectContaining({
        relations: expect.objectContaining({ category: true }),
      }),
      expect.anything(),
    );

    // NOTE: the color/name assertions (report.category.color === '#6366f1') were removed.
    // They were tautological: the mock pre-hydrates category on the input object and the
    // handler only spreads it through — the assertions proved nothing about eager-loading.
    // The include assertion above is the only one that would fail if eager-loading were dropped.
  });

  // ────────────────────────────────────────────────────────────────────────
  // Group 6 (design D8): resultMode + filterDescriptors on every catalog row.
  // ────────────────────────────────────────────────────────────────────────
  describe('resultMode and filterDescriptors (D8)', () => {
    let handlerWithRegistry: ReportingGetReportingCatalogReportHandler;
    const mockRegistry = { findByKey: vi.fn() };
    const mockGetReportsServiceForD8 = { main: vi.fn() };
    const mockGetFavoritesServiceForD8 = { main: vi.fn() };

    const serverCube = {
      key: 'cube.server',
      resultMode: 'server',
      filters: [
        {
          key: 'period',
          label: 'Periodo',
          widget: 'dateRange',
          operators: ['within'],
          target: { kind: 'interval', startSql: 'evt.start_at', endSql: 'evt.end_at' },
        },
      ],
    };
    const clientCubeNoFilters = { key: 'cube.client', resultMode: 'client' };

    beforeEach(async () => {
      vi.clearAllMocks();
      mockGetFavoritesServiceForD8.main.mockResolvedValue([]);
      mockRegistry.findByKey.mockImplementation((key: string) => {
        if (key === 'cube.server') return serverCube;
        if (key === 'cube.client') return clientCubeNoFilters;
        return undefined;
      });

      const moduleRef = await Test.createTestingModule({
        providers: [
          ReportingGetReportingCatalogReportHandler,
          { provide: 'REPORTING_GET_REPORTS_SERVICE', useValue: mockGetReportsServiceForD8 },
          {
            provide: 'REPORTING_GET_REPORT_FAVORITES_SERVICE',
            useValue: mockGetFavoritesServiceForD8,
          },
          { provide: 'REPORT_REGISTRY', useValue: mockRegistry },
        ],
      }).compile();

      handlerWithRegistry = moduleRef.get(ReportingGetReportingCatalogReportHandler);
    });

    it('each row carries its own cube resultMode', async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] });
      const serverReport = makeReport({
        id: 'r-server',
        definitionKey: 'cube.server',
        tenantId: 'tenant-A',
      });
      const clientReport = makeReport({
        id: 'r-client',
        definitionKey: 'cube.client',
        tenantId: 'tenant-A',
      });
      mockGetReportsServiceForD8.main.mockResolvedValue([serverReport, clientReport]);

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      const byId = Object.fromEntries((result as any[]).map((r) => [r.id, r]));
      expect(byId['r-server'].resultMode).toBe('server');
      expect(byId['r-client'].resultMode).toBe('client');
    });

    it("F3 (gate finding): resultMode has no '?? client' net — an unresolved cube leaves it undefined, never silently 'client'", async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] });
      // Cube resolves to undefined for this definitionKey (mockRegistry's fallback branch).
      const orphanReport = makeReport({
        id: 'r-orphan',
        definitionKey: 'cube.unregistered',
        tenantId: 'tenant-A',
      });
      mockGetReportsServiceForD8.main.mockResolvedValue([orphanReport]);

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      // The OLD `cube?.resultMode ?? 'client'` would silently report 'client' here —
      // this fails today and passes once the net is removed.
      expect((result as any[])[0].resultMode).toBeUndefined();
    });

    it('filterDescriptors mirror the cube declared filters in declaration order', async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] });
      const serverReport = makeReport({
        id: 'r-server',
        definitionKey: 'cube.server',
        tenantId: 'tenant-A',
      });
      mockGetReportsServiceForD8.main.mockResolvedValue([serverReport]);

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      expect((result as any[])[0].filterDescriptors).toEqual([
        { id: 'period', label: 'Periodo', widget: 'dateRange', operators: ['within'] },
      ]);
    });

    it('filterDescriptors is an empty array when the cube declares none', async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] });
      const clientReport = makeReport({
        id: 'r-client',
        definitionKey: 'cube.client',
        tenantId: 'tenant-A',
      });
      mockGetReportsServiceForD8.main.mockResolvedValue([clientReport]);

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      expect((result as any[])[0].filterDescriptors).toEqual([]);
    });

    it('lists a row without any cube-registration filter (an unregistered cube does not hide the row)', async () => {
      const account = makeAccount({ dTenants: ['tenant-A'] });
      const orphanReport = makeReport({
        id: 'r-orphan',
        definitionKey: 'cube.unregistered',
        tenantId: 'tenant-A',
      });
      mockGetReportsServiceForD8.main.mockResolvedValue([orphanReport]);

      const result = await handlerWithRegistry.main(undefined, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any);

      expect((result as any[])[0].id).toBe('r-orphan');
    });
  });
});
