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

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingGetReportingCatalogReportHandler,
        {
          provide: 'REPORTING_GET_REPORTS_SERVICE',
          useValue: mockGetReportsService,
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

    const reportTenantA = makeReport({ id: 'r-a', tenantId: 'tenant-A', category: 'Finance' });
    const reportTenantB = makeReport({ id: 'r-b', tenantId: 'tenant-B', category: 'HR' });
    const reportNullTenant = makeReport({
      id: 'r-null',
      tenantId: null,
      isSystem: true,
      category: 'Ops',
    });

    mockGetReportsService.main.mockResolvedValue([reportTenantA, reportTenantB, reportNullTenant]);

    const result = await handler.main(undefined, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    const ids = result.map((r: { id: string }) => r.id);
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

    const ids = result.map((r: { id: string }) => r.id);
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
    const r1 = makeReport({ id: 'r1', category: 'Finance', tenantId: 'tenant-A' });
    const r2 = makeReport({ id: 'r2', category: 'HR', tenantId: 'tenant-A' });

    mockGetReportsService.main.mockResolvedValue([r1, r2]);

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
});
