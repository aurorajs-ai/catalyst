/**
 * Unit tests for ReportingGetReportingCatalogReportHandler.
 *
 * Spec scenarios covered:
 *   - "Account without reporting permission receives empty catalog"
 *   - "Account only sees reports within their tenant scope"
 *   - "Catalog response includes favorites section"
 *   - "Catalog response groups reports by category"
 */
import { Test } from '@nestjs/testing';

import { ReportingGetReportingCatalogReportHandler } from './reporting-get-reporting-catalog-report.handler';

// ──────────────────────────────────────────────────────────────────────────────
// Minimal stubs
// ──────────────────────────────────────────────────────────────────────────────

const makeReport = (
  overrides: Partial<{
    id: string;
    definitionKey: string;
    name: string;
    category: string;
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
  category: 'Finance',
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

  const mockGetReportsService = { main: jest.fn() };
  const mockGetReportsFavoritesService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingGetReportingCatalogReportHandler,
        {
          provide: 'REPORTING_GET_REPORTS_SERVICE',
          useValue: mockGetReportsService,
        },
        {
          provide: 'REPORTING_GET_REPORT_FAVORITES_SERVICE',
          useValue: mockGetReportsFavoritesService,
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
  it('filters reports to those matching account.dTenants', async () => {
    const account = makeAccount({ dTenants: ['tenant-A'] });

    const reportTenantA = makeReport({ id: 'r-a', tenantId: 'tenant-A', category: 'Finance' });
    const reportTenantB = makeReport({ id: 'r-b', tenantId: 'tenant-B', category: 'HR' });
    const reportNullTenant = makeReport({
      id: 'r-null',
      tenantId: null,
      isSystem: true,
      category: 'Ops',
    });

    mockGetReportsService.main.mockResolvedValue([reportTenantA, reportTenantB, reportNullTenant]);
    mockGetReportsFavoritesService.main.mockResolvedValue([]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const allReports = result.flatMap((g: { reports: unknown[] }) => g.reports);
    const ids = allReports.map((r: { id: string }) => r.id);
    expect(ids).toContain('r-a');
    expect(ids).not.toContain('r-b');
    // null tenantId system report is included (global)
    expect(ids).toContain('r-null');
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: Catalog response includes favorites section
  // ────────────────────────────────────────────────────────────────────────
  it('includes a favorites group when account has favorited reports', async () => {
    const account = makeAccount();
    const favReport = makeReport({ id: 'fav-1', category: 'Finance' });

    mockGetReportsService.main.mockResolvedValue([favReport]);
    mockGetReportsFavoritesService.main.mockResolvedValue([
      { reportId: 'fav-1', accountId: account.id, isFavorite: true },
    ]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const favGroup = result.find((g: { group: string }) => g.group === '__favorites__');
    expect(favGroup).toBeDefined();
    expect(favGroup.reports).toHaveLength(1);
    expect(favGroup.reports[0].id).toBe('fav-1');
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4: Reports grouped by category
  // ────────────────────────────────────────────────────────────────────────
  it('groups reports by category', async () => {
    const account = makeAccount();
    const r1 = makeReport({ id: 'r1', category: 'Finance', tenantId: 'tenant-A' });
    const r2 = makeReport({ id: 'r2', category: 'Finance', tenantId: 'tenant-A' });
    const r3 = makeReport({ id: 'r3', category: 'HR', tenantId: 'tenant-A' });

    mockGetReportsService.main.mockResolvedValue([r1, r2, r3]);
    mockGetReportsFavoritesService.main.mockResolvedValue([]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const financeGroup = result.find((g: { group: string }) => g.group === 'Finance');
    const hrGroup = result.find((g: { group: string }) => g.group === 'HR');

    expect(financeGroup).toBeDefined();
    expect(financeGroup.reports).toHaveLength(2);
    expect(hrGroup).toBeDefined();
    expect(hrGroup.reports).toHaveLength(1);
  });
});
