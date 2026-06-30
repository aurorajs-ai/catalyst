/**
 * Unit tests for ReportingExecuteReportReportHandler (T18 — TDD).
 *
 * Spec scenarios covered:
 *   - Calls ExecuteReportService with key + selection + account + params
 *   - On success, dispatches UpdateReportExecutionCacheHandler in background (fire-and-forget)
 *   - Returns the ExecuteReportResult directly
 *   - Background cache update does NOT block the response
 *   - Missing currentAccount throws UnauthorizedException
 *
 * HR-ACL-001 COMPLY: accountId resolved from currentAccount, never from payload.
 */
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingExecuteReportReportHandler } from './reporting-execute-report-report.handler';

// ──────────────────────────────────────────────────────────────────────────────
// Stubs
// ──────────────────────────────────────────────────────────────────────────────

const makeAccount = () => ({
  id: 'account-uuid-1',
  dTenants: ['tenant-A'],
  dPermissions: { all: ['reporting.report.execute-report'] },
});

const stubResult = {
  columns: [{ key: 'category', type: 'dimension' }],
  rows: [['Finance']],
  meta: { total: null, mode: 'client' },
};

describe('ReportingExecuteReportReportHandler', () => {
  let handler: ReportingExecuteReportReportHandler;

  const mockExecuteReportService = { executeReport: jest.fn() };
  const mockUpdateCacheHandler = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    mockExecuteReportService.executeReport.mockResolvedValue(stubResult);

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingExecuteReportReportHandler,
        {
          provide: 'EXECUTE_REPORT_SERVICE',
          useValue: mockExecuteReportService,
        },
        {
          provide: 'UPDATE_REPORT_EXECUTION_CACHE_HANDLER',
          useValue: mockUpdateCacheHandler,
        },
      ],
    }).compile();

    handler = moduleRef.get(ReportingExecuteReportReportHandler);
  });

  it('calls ExecuteReportService with key, selection, account, and params, and returns result', async () => {
    const account = makeAccount();
    const payload = {
      definitionKey: 'reporting.pilot',
      selection: { dimensions: ['category'], measures: ['count'] },
      params: {},
    };

    const result = await handler.main(payload as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(mockExecuteReportService.executeReport).toHaveBeenCalledWith(
      'reporting.pilot',
      expect.objectContaining({ dimensions: ['category'], measures: ['count'] }),
      expect.objectContaining({ dTenants: ['tenant-A'] }),
      expect.any(Object),
    );
    expect(result).toEqual(stubResult);
  });

  it('dispatches UpdateReportExecutionCacheHandler in background after successful execution', async () => {
    const account = makeAccount();
    const payload = {
      definitionKey: 'reporting.pilot',
      selection: { dimensions: [], measures: [] },
      params: {},
    };

    await handler.main(payload as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    await Promise.resolve(); // flush microtasks
    expect(mockUpdateCacheHandler.main).toHaveBeenCalledWith(
      expect.objectContaining({
        definitionKey: 'reporting.pilot',
        rowCount: expect.any(Number),
      }),
      expect.anything(),
    );
  });

  it('returns the result before the cache update resolves (non-blocking)', async () => {
    const account = makeAccount();
    let cacheResolved = false;

    mockUpdateCacheHandler.main.mockImplementation(
      () =>
        new Promise((resolve) => {
          setTimeout(() => {
            cacheResolved = true;
            resolve(undefined);
          }, 100);
        }),
    );

    const payload = {
      definitionKey: 'reporting.pilot',
      selection: { dimensions: [], measures: [] },
      params: {},
    };

    const result = await handler.main(payload as any, undefined, {
      timezone: 'UTC',
      repositoryOptions: { auditing: null },
      currentAccount: account,
    } as any);

    expect(result).toEqual(stubResult);
    expect(cacheResolved).toBe(false);
  });

  it('throws UnauthorizedException when currentAccount is absent', async () => {
    const payload = {
      definitionKey: 'reporting.pilot',
      selection: { dimensions: [], measures: [] },
      params: {},
    };

    await expect(
      handler.main(payload as any, undefined, {
        timezone: 'UTC',
        repositoryOptions: { auditing: null },
        currentAccount: null,
      } as any),
    ).rejects.toThrow(UnauthorizedException);

    expect(mockExecuteReportService.executeReport).not.toHaveBeenCalled();
  });
});
