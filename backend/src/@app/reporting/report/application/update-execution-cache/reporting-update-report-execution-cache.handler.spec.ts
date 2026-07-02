/**
 * Unit tests for ReportingUpdateReportExecutionCacheHandler.
 *
 * Spec scenarios covered:
 *   - "Find is scoped to the current account's tenants" (fixes the cross-tenant
 *     IDOR: definitionKey is user-settable and NOT unique, so an unscoped find
 *     could update another tenant's report row).
 *   - "Global reports (tenantId = null) remain matchable" (mirrors the visibility
 *     rule used by GetReportingCatalog: tenantId IS NULL OR tenantId IN dTenants).
 *   - "No currentAccount → skip the cache update without throwing" (fire-and-forget
 *     — never propagate to the caller).
 *   - "Errors are logged and swallowed, never propagated" (fire-and-forget).
 */
import { Operator } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';

import { ReportingUpdateReportExecutionCacheHandler } from './reporting-update-report-execution-cache.handler';

const makeAccount = (id = 'account-uuid-1', dTenants: string[] = ['tenant-A']) => ({
  id,
  dTenants,
  dPermissions: { all: ['reporting.report.get'] },
});

describe('ReportingUpdateReportExecutionCacheHandler', () => {
  let handler: ReportingUpdateReportExecutionCacheHandler;

  const mockFindReportService = { main: jest.fn() };
  const mockUpdateService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingUpdateReportExecutionCacheHandler,
        { provide: 'REPORTING_FIND_REPORT_SERVICE', useValue: mockFindReportService },
        { provide: 'REPORTING_UPDATE_REPORT_BY_ID_SERVICE', useValue: mockUpdateService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingUpdateReportExecutionCacheHandler);
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 1: Find is scoped to the current account's tenants.
  // This FAILS if the find WHERE clause contains only { definitionKey } with
  // no tenant predicate — the cross-tenant IDOR this fix closes.
  // ────────────────────────────────────────────────────────────────────────
  it('scopes the find to definitionKey AND (tenantId IS NULL OR tenantId IN dTenants)', async () => {
    const account = makeAccount('account-uuid-1', ['tenant-A', 'tenant-B']);
    mockFindReportService.main.mockResolvedValue({ id: 'report-uuid-1' });

    await handler.main({ definitionKey: 'reporting.pilot', rowCount: 10 }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockFindReportService.main).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          [Operator.and]: [
            { definitionKey: 'reporting.pilot' },
            {
              [Operator.or]: [
                { tenantId: { [Operator.is]: null } },
                { tenantId: { [Operator.in]: ['tenant-A', 'tenant-B'] } },
              ],
            },
          ],
        },
      }),
      undefined,
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 2: currentAccount absent → skip the cache update entirely.
  // Fire-and-forget: must never throw, and must not call the find service at
  // all (nothing to scope the query with).
  // ────────────────────────────────────────────────────────────────────────
  it('skips the cache update without throwing when currentAccount is absent', async () => {
    await expect(
      handler.main({ definitionKey: 'reporting.pilot', rowCount: 10 }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
      } as any),
    ).resolves.not.toThrow();

    expect(mockFindReportService.main).not.toHaveBeenCalled();
    expect(mockUpdateService.main).not.toHaveBeenCalled();
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 3: report found within the account's tenant scope → cache updated.
  // ────────────────────────────────────────────────────────────────────────
  it('updates lastRunAt and lastRowCount when a report is found in scope', async () => {
    const account = makeAccount();
    mockFindReportService.main.mockResolvedValue({ id: 'report-uuid-1' });

    await handler.main({ definitionKey: 'reporting.pilot', rowCount: 42 }, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockUpdateService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'report-uuid-1', lastRowCount: 42 }),
      expect.objectContaining({ where: { id: 'report-uuid-1' } }),
      expect.anything(),
    );
  });

  // ────────────────────────────────────────────────────────────────────────
  // Scenario 4: errors are logged and swallowed — fire-and-forget never
  // propagates to the caller (preserves pre-existing behavior).
  // ────────────────────────────────────────────────────────────────────────
  it('swallows errors from the find service and never throws', async () => {
    const account = makeAccount();
    mockFindReportService.main.mockRejectedValue(new Error('boom'));

    await expect(
      handler.main({ definitionKey: 'reporting.pilot', rowCount: 1 }, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: account,
      } as any),
    ).resolves.not.toThrow();

    expect(mockUpdateService.main).not.toHaveBeenCalled();
  });
});
