import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_JOB_NAME,
  BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
} from './business-partner-portal-purchase-invoice-archive-producer.service.js';

const inContext = <T>(fn: () => T): T =>
  RequestContext.run(
    {
      correlationId: 'corr-producer',
      actor: { kind: 'account', id: 'account-producer' },
      impersonatedBy: null,
      tenants: ['tenant-producer'],
    },
    fn,
  );

describe('BusinessPartnerPortalPurchaseInvoiceArchiveProducerService', () => {
  const queue = { add: vi.fn(), getJob: vi.fn() };
  const createTraceService = { main: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceArchiveProducerService;

  const existingJob = (state: string) => ({
    getState: vi.fn().mockResolvedValue(state),
    remove: vi.fn().mockResolvedValue(undefined),
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    queue.add.mockResolvedValue(undefined);
    queue.getJob.mockResolvedValue(undefined);
    createTraceService.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceArchiveProducerService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_QUEUE),
          useValue: queue,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceArchiveProducerService);
  });

  it('enqueues one job carrying only the invoice id, under a job id derived from the invoice alone', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add).toHaveBeenCalledTimes(1);
    expect(queue.add).toHaveBeenCalledWith(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVE_JOB_NAME,
      { invoiceId: 'inv-1', __requestContext: expect.any(Object) },
      { jobId: 'archive-inv-1' },
    );
  });

  it('never puts a colon in the job id: BullMQ forbids it', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add.mock.calls[0]![2].jobId).not.toContain(':');
  });

  describe('a job with that id that already exists', () => {
    it.each(['completed', 'failed'])(
      'is removed before adding when it is %s: it belongs to an entry that already ended',
      async (state) => {
        const job = existingJob(state);
        queue.getJob.mockResolvedValue(job);
        const sequence: string[] = [];
        job.remove.mockImplementation(async () => {
          sequence.push('remove');
        });
        queue.add.mockImplementation(async () => {
          sequence.push('add');
        });

        await inContext(() => service.enqueue('inv-1'));

        expect(queue.getJob).toHaveBeenCalledWith('archive-inv-1');
        expect(sequence).toEqual(['remove', 'add']);
      },
    );

    it.each(['waiting', 'active', 'delayed'])(
      'is left alone when it is %s: it is the live job of this invoice',
      async (state) => {
        const job = existingJob(state);
        queue.getJob.mockResolvedValue(job);

        await inContext(() => service.enqueue('inv-1'));

        expect(job.remove).not.toHaveBeenCalled();
      },
    );
  });

  it('writes no trace when the enqueue succeeds', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(createTraceService.main).not.toHaveBeenCalled();
  });

  describe('a failed enqueue', () => {
    beforeEach(() => {
      queue.add.mockRejectedValue(new Error('redis down'));
    });

    it('writes an ARCHIVE_FAILED trace of kind ENQUEUE and leaves the invoice where it is', async () => {
      await inContext(() => service.enqueue('inv-1'));

      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.ARCHIVE_FAILED,
          accountId: null,
          detail: { kind: 'ENQUEUE', error: { name: 'Error', message: 'redis down' } },
        }),
      );
    });

    it('also traces the failure when the lookup of the existing job fails', async () => {
      queue.add.mockResolvedValue(undefined);
      queue.getJob.mockRejectedValue(new Error('redis down'));

      await inContext(() => service.enqueue('inv-1'));

      expect(queue.add).not.toHaveBeenCalled();
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
    });

    it('does not throw, even when the trace cannot be written either: the sent event already fired', async () => {
      createTraceService.main.mockRejectedValue(new Error('database down'));

      await expect(inContext(() => service.enqueue('inv-1'))).resolves.toBeUndefined();
    });
  });

  describe('request context envelope', () => {
    it('carries the producer context in the job data under __requestContext', async () => {
      await inContext(() => service.enqueue('inv-1'));

      expect(queue.add).toHaveBeenCalledTimes(1);
      expect(queue.add.mock.calls[0]![1]).toMatchObject({
        invoiceId: 'inv-1',
        __requestContext: {
          correlationId: 'corr-producer',
          actor: { kind: 'account', id: 'account-producer' },
          impersonatedBy: null,
          tenants: ['tenant-producer'],
        },
      });
    });

    it('throws outside a context and adds no job', async () => {
      await expect(service.enqueue('inv-1')).rejects.toThrow(RequestContextNotOpenError);

      expect(queue.add).not.toHaveBeenCalled();
    });
  });
});
