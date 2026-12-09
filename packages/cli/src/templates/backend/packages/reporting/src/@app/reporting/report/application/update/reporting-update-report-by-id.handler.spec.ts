/**
 * Write-contract of the report update-by-id handler: the schema decorators run for real
 * (real `ReportingReportFieldSchema`), so removing a `createOnly` / `readOnly` flag from
 * `blueprint/reporting/report.module.yaml` makes these cases fail.
 */
import { BadRequestException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';

import { ReportingFindReportByIdService } from '@app/reporting/report/application/find/reporting-find-report-by-id.service.js';
import { ReportingUpdateReportByIdService } from '@app/reporting/report/application/update/reporting-update-report-by-id.service.js';

import { ReportingUpdateReportByIdHandler } from './reporting-update-report-by-id.handler.js';

const REPORT_ID = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
const handlerMeta = { timezone: 'UTC', repositoryOptions: { auditing: null } };

describe('ReportingUpdateReportByIdHandler — write contract', () => {
  let handler: ReportingUpdateReportByIdHandler;

  const updateByIdService = { main: vi.fn() };
  const findByIdService = { main: vi.fn() };
  const eventEmitter = { emit: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();
    findByIdService.main.mockResolvedValue({ id: REPORT_ID, description: 'old' });

    const moduleRef = await Test.createTestingModule({
      providers: [
        ReportingUpdateReportByIdHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: ReportingUpdateReportByIdService, useValue: updateByIdService },
        { provide: ReportingFindReportByIdService, useValue: findByIdService },
      ],
    }).compile();

    handler = moduleRef.get(ReportingUpdateReportByIdHandler);
  });

  it('accepts an editable field and delegates to the update service', async () => {
    await handler.main({ id: REPORT_ID, description: 'new' } as any, undefined, handlerMeta as any);

    expect(updateByIdService.main).toHaveBeenCalledWith(
      expect.objectContaining({ id: REPORT_ID, description: 'new' }),
      undefined,
      handlerMeta,
    );
  });

  describe.each([
    ['name', 'Renamed'],
    ['definitionKey', 'reporting.other'],
    ['isSystem', false],
    ['selection', { dimensions: [] }],
  ])('createOnly field %s', (field, value) => {
    it('is rejected on update with 400', async () => {
      await expect(
        handler.main({ id: REPORT_ID, [field]: value } as any, undefined, handlerMeta as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ['visibility', 'account'],
    ['lastRunAt', '2026-01-01T00:00:00.000Z'],
    ['lastRowCount', 7],
  ])('readOnly field %s', (field, value) => {
    it('is rejected on update with 400', async () => {
      await expect(
        handler.main({ id: REPORT_ID, [field]: value } as any, undefined, handlerMeta as any),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(updateByIdService.main).not.toHaveBeenCalled();
    });
  });
});
