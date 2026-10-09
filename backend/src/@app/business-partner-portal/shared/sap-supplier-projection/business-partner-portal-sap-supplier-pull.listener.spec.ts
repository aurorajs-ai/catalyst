import {
  BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE,
  type BusinessPartnerPortalSapPullRecord,
} from '@bridges/business-partner-portal/sap-pull/index.js';
import { sapPullPendingEvent } from '@bridges/sap-integration/sap-pull-record/index.js';
import { BadRequestException, Logger } from '@nestjs/common';
import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { BusinessPartnerPortalSapSupplierProjectionService } from './business-partner-portal-sap-supplier-projection.service.js';
import { BusinessPartnerPortalSapSupplierPullListener } from './business-partner-portal-sap-supplier-pull.listener.js';

const row = (id: string, attempts = 0): BusinessPartnerPortalSapPullRecord => ({
  id,
  rowId: Number(id),
  businessObjectCode: 'BusinessPartner',
  sapKey: `bp-${id}`,
  payload: { BusinessPartner: `bp-${id}` },
  attempts,
});

describe('BusinessPartnerPortalSapSupplierPullListener', () => {
  let moduleRef: TestingModule;
  let listener: BusinessPartnerPortalSapSupplierPullListener;
  let queue: { findProcessable: Mock; markProcessed: Mock; markFailed: Mock };
  let projection: { project: Mock };

  beforeEach(async () => {
    queue = {
      findProcessable: vi.fn().mockResolvedValue([]),
      markProcessed: vi.fn().mockResolvedValue(undefined),
      markFailed: vi.fn().mockResolvedValue(undefined),
    };
    projection = { project: vi.fn().mockResolvedValue(undefined) };
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        BusinessPartnerPortalSapSupplierPullListener,
        { provide: BUSINESS_PARTNER_PORTAL_SAP_PULL_QUEUE, useValue: queue },
        { provide: BusinessPartnerPortalSapSupplierProjectionService, useValue: projection },
      ],
    }).compile();
    await moduleRef.init();

    listener = moduleRef.get(BusinessPartnerPortalSapSupplierPullListener);
  });

  afterEach(async () => {
    await moduleRef.close();
    vi.restoreAllMocks();
  });

  it('wakes up on the doorbell of the BusinessPartner business object', async () => {
    await moduleRef.get(EventEmitter2).emitAsync(sapPullPendingEvent('BusinessPartner'));

    expect(queue.findProcessable).toHaveBeenCalledWith('BusinessPartner');
  });

  it('does not wake up on the doorbell of another business object', async () => {
    await moduleRef.get(EventEmitter2).emitAsync(sapPullPendingEvent('Customer'));

    expect(queue.findProcessable).not.toHaveBeenCalled();
  });

  it('projects every row in the order the queue returns them and marks each processed', async () => {
    queue.findProcessable.mockResolvedValue([row('1'), row('2')]);

    await listener.main();

    expect(projection.project.mock.calls.map(([payload]) => payload)).toEqual([
      { BusinessPartner: 'bp-1' },
      { BusinessPartner: 'bp-2' },
    ]);
    expect(queue.markProcessed.mock.calls.map(([record]) => record.id)).toEqual(['1', '2']);
    expect(queue.markFailed).not.toHaveBeenCalled();
  });

  it('marks a failing row failed with its message and still processes the next ones', async () => {
    queue.findProcessable.mockResolvedValue([row('1', 2), row('2')]);
    projection.project.mockRejectedValueOnce(new Error('boom'));

    await listener.main();

    expect(queue.markFailed).toHaveBeenCalledWith(row('1', 2), 'boom');
    expect(queue.markProcessed).toHaveBeenCalledTimes(1);
    expect(queue.markProcessed.mock.calls[0][0].id).toBe('2');
  });

  it('stores the detail of an HTTP exception, not its generic message', async () => {
    queue.findProcessable.mockResolvedValue([row('1')]);
    projection.project.mockRejectedValueOnce(
      new BadRequestException([
        { message: 'legalEntityIds: expected at least 1 element(s), got 0' },
      ]),
    );

    await listener.main();

    expect(queue.markFailed.mock.calls[0][1]).toContain('legalEntityIds');
  });

  it('keeps going when marking one row fails', async () => {
    queue.findProcessable.mockResolvedValue([row('1'), row('2')]);
    queue.markProcessed.mockRejectedValueOnce(new Error('db down'));

    await listener.main();

    expect(projection.project).toHaveBeenCalledTimes(2);
  });

  it('never throws to the event emitter when the queue cannot be read', async () => {
    queue.findProcessable.mockRejectedValue(new Error('db down'));

    await expect(listener.main()).resolves.toBeUndefined();
  });

  it('does not run two passes at once: a doorbell during a pass triggers one more pass after it', async () => {
    let release: () => void = () => undefined;
    queue.findProcessable
      .mockImplementationOnce(() => new Promise((resolve) => (release = () => resolve([row('1')]))))
      .mockResolvedValue([]);

    const first = listener.main();
    const second = listener.main();
    const third = listener.main();
    release();
    await Promise.all([first, second, third]);

    expect(queue.findProcessable).toHaveBeenCalledTimes(2);
    expect(projection.project).toHaveBeenCalledTimes(1);
  });
});
