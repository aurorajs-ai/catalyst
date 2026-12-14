import { RequestContext, RequestContextNotOpenError } from '@aurorajs.dev/core-back';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_JOB_NAME,
  BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
} from './business-partner-portal-purchase-invoice-processing-producer.service.js';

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

describe('BusinessPartnerPortalPurchaseInvoiceProcessingProducerService', () => {
  const queue = { add: vi.fn(), getJob: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceProcessingProducerService;

  const finishedJob = (state: string) => ({
    getState: vi.fn().mockResolvedValue(state),
    remove: vi.fn().mockResolvedValue(undefined),
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    queue.add.mockResolvedValue(undefined);
    queue.getJob.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_QUEUE),
          useValue: queue,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceProcessingProducerService);
  });

  it('enqueues one job carrying only the invoice id, under the job id process-<invoiceId>', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add).toHaveBeenCalledWith(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_PROCESSING_JOB_NAME,
      { invoiceId: 'inv-1', __requestContext: expect.any(Object) },
      { jobId: 'process-inv-1' },
    );
  });

  it('never puts a colon in the job id: BullMQ forbids it', async () => {
    await inContext(() => service.enqueue('inv-1'));

    expect(queue.add.mock.calls[0]![2].jobId).not.toContain(':');
  });

  it.each(['completed', 'failed'])(
    'removes a %s job with that id first: a finished job of an earlier entry must not swallow the new one',
    async (state) => {
      const job = finishedJob(state);
      queue.getJob.mockResolvedValue(job);

      await inContext(() => service.enqueue('inv-1'));

      expect(queue.getJob).toHaveBeenCalledWith('process-inv-1');
      expect(job.remove).toHaveBeenCalledTimes(1);
      expect(job.remove.mock.invocationCallOrder[0]).toBeLessThan(
        queue.add.mock.invocationCallOrder[0]!,
      );
    },
  );

  it.each(['waiting', 'delayed', 'active'])(
    'leaves a %s job alone: BullMQ absorbs the repeated enqueue',
    async (state) => {
      const job = finishedJob(state);
      queue.getJob.mockResolvedValue(job);

      await inContext(() => service.enqueue('inv-1'));

      expect(job.remove).not.toHaveBeenCalled();
    },
  );

  it('logs and does not throw when the enqueue fails: the caller already committed and the sweep enqueues again', async () => {
    queue.add.mockRejectedValue(new Error('redis down'));

    await expect(inContext(() => service.enqueue('inv-1'))).resolves.toBeUndefined();

    expect(Logger.prototype.error).toHaveBeenCalledWith(expect.stringContaining('redis down'));
  });

  it('logs and does not throw when the lookup of the existing job fails', async () => {
    queue.getJob.mockRejectedValue(new Error('redis down'));

    await expect(inContext(() => service.enqueue('inv-1'))).resolves.toBeUndefined();

    expect(queue.add).not.toHaveBeenCalled();
    expect(Logger.prototype.error).toHaveBeenCalled();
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
