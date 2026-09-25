/**
 * Unit tests for ReportingExecuteReportReportHandler — execute BY REPORT INSTANCE
 * (design D2, group 5 — TDD).
 *
 * Spec scenarios covered (specs/report-catalog/spec.md, "Report execution by instance"):
 *   - Visible report executes with its stored definitionKey + selection, merged
 *     with the runtime filters/sort/pagination.
 *   - Missing report id and an invisible row both throw the SAME NotFoundException
 *     — the engine (executeReportService) is NEVER called in either case.
 *   - No currentAccount → UnauthorizedException.
 *   - Cache update dispatched with { reportId, rowCount }, fire-and-forget (not awaited).
 *
 * HR-ACL-001 COMPLY: account from currentAccount, never from payload.
 */
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingExecuteReportReportHandler } from './reporting-execute-report-report.handler.js';

// ──────────────────────────────────────────────────────────────────────────────
// Stubs
// ──────────────────────────────────────────────────────────────────────────────

const makeAccount = (overrides: Partial<{ id: string; dTenants: string[] }> = {}) => ({
  id: 'account-uuid-1',
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.report.get'] },
  ...overrides,
});

const makeReportRow = (
  overrides: Partial<{
    id: string;
    definitionKey: string;
    selection: unknown;
    tenantId: string | null;
    isSystem: boolean;
    accountId: string | null;
  }> = {},
) => ({
  id: 'report-uuid-1',
  definitionKey: 'reporting.iam.accounts-by-role',
  selection: { dimensions: ['role'], measures: ['total_accounts'] },
  tenantId: 'tenant-A',
  isSystem: true,
  accountId: null,
  ...overrides,
});

const stubResult = {
  columns: [{ key: 'role', type: 'dimension' }],
  rows: [['Admin']],
  meta: { total: null, mode: 'client' },
};

describe('ReportingExecuteReportReportHandler', () => {
  let handler: ReportingExecuteReportReportHandler;

  const mockExecuteReportService = { executeReport: vi.fn() };
  const mockUpdateCacheHandler = { main: vi.fn() };
  const mockFindReportByIdService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    mockExecuteReportService.executeReport.mockResolvedValue(stubResult);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingExecuteReportReportHandler,
        { provide: 'EXECUTE_REPORT_SERVICE', useValue: mockExecuteReportService },
        { provide: 'UPDATE_REPORT_EXECUTION_CACHE_HANDLER', useValue: mockUpdateCacheHandler },
        { provide: 'REPORTING_FIND_REPORT_BY_ID_SERVICE', useValue: mockFindReportByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingExecuteReportReportHandler);
  });

  it('executes a visible report with its stored definitionKey + selection and the runtime params', async () => {
    const account = makeAccount();
    const report = makeReportRow();
    mockFindReportByIdService.main.mockResolvedValue(report);

    const payload = {
      reportId: report.id,
      filters: [{ id: 'is_active', operator: 'eq' as const, value: { boolean: true } }],
      sort: [{ id: 'total_accounts', desc: true }],
      pagination: { page: 1, pageSize: 10 },
    };

    const result = await handler.main(payload, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockFindReportByIdService.main).toHaveBeenCalledWith(
      report.id,
      undefined,
      expect.anything(),
    );
    expect(mockExecuteReportService.executeReport).toHaveBeenCalledWith(
      report.definitionKey,
      report.selection,
      expect.objectContaining({ dTenants: ['tenant-A'] }),
      expect.objectContaining({
        filters: payload.filters,
        sort: payload.sort,
        pagination: payload.pagination,
      }),
    );
    expect(result).toEqual(stubResult);
  });

  it('throws NotFoundException when the report id matches no row, without calling the engine', async () => {
    mockFindReportByIdService.main.mockResolvedValue(null);

    await expect(
      handler.main({ reportId: 'missing-id' }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any),
    ).rejects.toThrow(NotFoundException);

    expect(mockExecuteReportService.executeReport).not.toHaveBeenCalled();
  });

  it('throws the SAME NotFoundException for a report the account cannot see, without calling the engine', async () => {
    const privateReport = makeReportRow({ isSystem: false, accountId: 'someone-else' });
    mockFindReportByIdService.main.mockResolvedValue(privateReport);

    await expect(
      handler.main({ reportId: privateReport.id }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any),
    ).rejects.toThrow(NotFoundException);

    expect(mockExecuteReportService.executeReport).not.toHaveBeenCalled();
  });

  it('F5 (test quality): missing and invisible reports throw the EXACT SAME message — no existence oracle', async () => {
    mockFindReportByIdService.main.mockResolvedValueOnce(null);
    let missingMessage: string | undefined;
    try {
      await handler.main({ reportId: 'missing-id' }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any);
    } catch (err) {
      missingMessage = (err as NotFoundException).message;
    }

    const privateReport = makeReportRow({ isSystem: false, accountId: 'someone-else' });
    mockFindReportByIdService.main.mockResolvedValueOnce(privateReport);
    let invisibleMessage: string | undefined;
    try {
      await handler.main({ reportId: privateReport.id }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount(),
      } as any);
    } catch (err) {
      invisibleMessage = (err as NotFoundException).message;
    }

    expect(missingMessage).toBeDefined();
    expect(missingMessage).toBe(invisibleMessage);
  });

  it('F5 (test quality): forwards dPermissions.all as the engine\'s "permissions" argument', async () => {
    const account = makeAccount();
    const report = makeReportRow();
    mockFindReportByIdService.main.mockResolvedValue(report);

    await handler.main({ reportId: report.id }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockExecuteReportService.executeReport).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      expect.objectContaining({ permissions: account.dPermissions.all }),
      expect.anything(),
    );
  });

  it('reports outside the tenant scope fail with the same not-found error, without calling the engine', async () => {
    const otherTenantReport = makeReportRow({
      tenantId: 'tenant-B',
      isSystem: false,
      accountId: 'account-uuid-1',
    });
    mockFindReportByIdService.main.mockResolvedValue(otherTenantReport);

    await expect(
      handler.main({ reportId: otherTenantReport.id }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: makeAccount({ dTenants: ['tenant-A'] }),
      } as any),
    ).rejects.toThrow(NotFoundException);

    expect(mockExecuteReportService.executeReport).not.toHaveBeenCalled();
  });

  it('throws UnauthorizedException when currentAccount is absent, without looking up the report', async () => {
    await expect(
      handler.main({ reportId: 'any-id' }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: null,
      } as any),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockFindReportByIdService.main).not.toHaveBeenCalled();
    expect(mockExecuteReportService.executeReport).not.toHaveBeenCalled();
  });

  it('dispatches the cache update with { reportId, rowCount } in the background (not awaited)', async () => {
    const report = makeReportRow();
    mockFindReportByIdService.main.mockResolvedValue(report);
    let cacheResolved = false;
    mockUpdateCacheHandler.main.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            cacheResolved = true;
            resolve(undefined);
          }, 50);
        }),
    );

    const result = await handler.main({ reportId: report.id }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: makeAccount(),
    } as any);

    expect(result).toEqual(stubResult);
    expect(cacheResolved).toBe(false); // response returned BEFORE the cache update resolves

    await Promise.resolve();
    expect(mockUpdateCacheHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({ reportId: report.id, rowCount: expect.any(Number) }),
      expect.anything(),
    );
  });

  it('F2 (gate finding): a SHARED row (tenantId null) dispatches NO cache update — would leak usage across tenants', async () => {
    const sharedReport = makeReportRow({ tenantId: null });
    mockFindReportByIdService.main.mockResolvedValue(sharedReport);

    await handler.main({ reportId: sharedReport.id }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: makeAccount(),
    } as any);

    await Promise.resolve();
    await Promise.resolve();
    expect(mockUpdateCacheHandler.main).not.toHaveBeenCalled();
  });

  it('F2 (gate finding): a TENANT-scoped row dispatches the cache update with { reportId, rowCount }', async () => {
    const tenantReport = makeReportRow({ tenantId: 'tenant-A' });
    mockFindReportByIdService.main.mockResolvedValue(tenantReport);

    await handler.main({ reportId: tenantReport.id }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: makeAccount(),
    } as any);

    await Promise.resolve();
    expect(mockUpdateCacheHandler.main).toHaveBeenCalledWith(
      { reportId: tenantReport.id, rowCount: expect.any(Number) },
      expect.anything(),
    );
  });
});
