/**
 * Unit tests for ReportingUpdateReportExecutionCacheHandler — by-id update
 * (design D2, group 5 — TDD).
 *
 * The row was already resolved and visibility-checked by the execute handler
 * before this fires (fire-and-forget), so the input is just `{ reportId, rowCount }`
 * and the update targets that id directly — no definitionKey + tenant lookup
 * (which could update the WRONG row when two tenants share a definitionKey).
 *
 * Spec scenarios covered:
 *   - Updates lastRunAt and lastRowCount on the row identified by reportId.
 *   - Errors are logged and swallowed, never propagated (fire-and-forget).
 */
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { ReportingUpdateReportByIdService } from '@app/reporting/report/application/update/reporting-update-report-by-id.service.js';
import { ReportingDrizzleReportRepository } from '@app/reporting/report/infrastructure/drizzle/reporting-drizzle-report.repository.js';

import { ReportingUpdateReportExecutionCacheHandler } from './reporting-update-report-execution-cache.handler.js';

describe('ReportingUpdateReportExecutionCacheHandler', () => {
  let handler: ReportingUpdateReportExecutionCacheHandler;

  const mockUpdateService = { main: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingUpdateReportExecutionCacheHandler,
        { provide: 'REPORTING_UPDATE_REPORT_BY_ID_SERVICE', useValue: mockUpdateService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingUpdateReportExecutionCacheHandler);
  });

  it('updates lastRunAt and lastRowCount on the row identified by reportId', async () => {
    mockUpdateService.main.mockResolvedValue({ id: 'report-uuid-1' });

    await handler.main({ reportId: 'report-uuid-1', rowCount: 42 });

    expect(mockUpdateService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'report-uuid-1', lastRowCount: 42 }),
      expect.objectContaining({ where: { id: { eq: 'report-uuid-1' } } }),
      undefined,
    );
  });

  it('swallows errors from the update service and never throws', async () => {
    mockUpdateService.main.mockRejectedValue(new Error('boom'));

    await expect(handler.main({ reportId: 'report-uuid-1', rowCount: 1 })).resolves.not.toThrow();
  });

  it('never targets a row by definitionKey (the by-id fix — no cross-tenant IDOR)', async () => {
    mockUpdateService.main.mockResolvedValue({ id: 'report-uuid-1' });

    await handler.main({ reportId: 'report-uuid-1', rowCount: 5 });

    const [, constraint] = mockUpdateService.main.mock.calls[0];
    expect(constraint).not.toHaveProperty('where.definitionKey');
  });

  describe('against the real update service (readOnly fields must not be rejected)', () => {
    it('writes lastRunAt and lastRowCount through ReportingUpdateReportByIdService without a 400', async () => {
      const repository = { updateById: vi.fn().mockResolvedValue(undefined) };
      const moduleRef = await Test.createTestingModule({
        providers: [
          ReportingUpdateReportExecutionCacheHandler,
          ReportingUpdateReportByIdService,
          { provide: ReportingDrizzleReportRepository, useValue: repository },
          {
            provide: 'REPORTING_UPDATE_REPORT_BY_ID_SERVICE',
            useExisting: ReportingUpdateReportByIdService,
          },
        ],
      }).compile();
      const realHandler = moduleRef.get(ReportingUpdateReportExecutionCacheHandler);
      const errorSpy = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

      await realHandler.main({ reportId: 'report-uuid-1', rowCount: 42 });

      expect(errorSpy).not.toHaveBeenCalled();
      expect(repository.updateById).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'report-uuid-1',
          lastRowCount: 42,
          lastRunAt: expect.any(String),
        }),
        expect.anything(),
      );
    });
  });
});
