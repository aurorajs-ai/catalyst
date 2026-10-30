import { BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-state-mover.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE } from '@config/bullmq/index.js';
import { getQueueToken } from '@nestjs/bullmq';
import { Test } from '@nestjs/testing';
import {
  BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_JOB_NAME,
  BusinessPartnerPortalPurchaseInvoiceSendProducerService,
} from './business-partner-portal-purchase-invoice-send-producer.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceSendProducerService', () => {
  const queue = { add: vi.fn(), getJob: vi.fn() };
  const createTraceService = { main: vi.fn() };
  const stateMover = { moveTo: vi.fn() };
  const txMeta = { repositoryOptions: { transaction: { marker: 'MOVE_TX' } } };
  let service: BusinessPartnerPortalPurchaseInvoiceSendProducerService;

  const finishedJob = (state: string) => ({
    getState: vi.fn().mockResolvedValue(state),
    remove: vi.fn().mockResolvedValue(undefined),
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    queue.add.mockResolvedValue(undefined);
    queue.getJob.mockResolvedValue(undefined);
    createTraceService.main.mockResolvedValue(undefined);
    stateMover.moveTo.mockImplementation(
      async (
        _id: string,
        _code: string,
        _meta?: unknown,
        inTransaction?: (meta: unknown) => Promise<void>,
      ) => {
        await inTransaction?.(txMeta);
      },
    );

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceSendProducerService,
        {
          provide: getQueueToken(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_QUEUE),
          useValue: queue,
        },
        {
          provide: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
          useValue: createTraceService,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderStateMoverService,
          useValue: stateMover,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceSendProducerService);
  });

  it('enqueues one job carrying only the invoice id, under a job id derived from the invoice alone', async () => {
    await service.enqueue('inv-1');

    expect(queue.add).toHaveBeenCalledTimes(1);
    expect(queue.add).toHaveBeenCalledWith(
      BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SEND_JOB_NAME,
      { invoiceId: 'inv-1' },
      { jobId: 'send-inv-1' },
    );
  });

  it('uses the same job id on every call, so BullMQ absorbs a second enqueue while one job is live', async () => {
    await service.enqueue('inv-1');
    await service.enqueue('inv-1');

    expect(queue.add.mock.calls[0]![2].jobId).toBe(queue.add.mock.calls[1]![2].jobId);
  });

  it('gives different invoices different job ids and never puts a colon in one: BullMQ forbids it', async () => {
    await service.enqueue('inv-1');
    await service.enqueue('inv-2');

    expect(queue.add.mock.calls[0]![2].jobId).not.toBe(queue.add.mock.calls[1]![2].jobId);
    expect(queue.add.mock.calls[0]![2].jobId).not.toContain(':');
  });

  describe('a job with that id that already exists', () => {
    it.each(['completed', 'failed'])(
      'is removed before adding when it is %s: it belongs to an entry that already ended',
      async (state) => {
        const job = finishedJob(state);
        queue.getJob.mockResolvedValue(job);
        const sequence: string[] = [];
        job.remove.mockImplementation(async () => {
          sequence.push('remove');
        });
        queue.add.mockImplementation(async () => {
          sequence.push('add');
        });

        await service.enqueue('inv-1');

        expect(queue.getJob).toHaveBeenCalledWith('send-inv-1');
        expect(sequence).toEqual(['remove', 'add']);
      },
    );

    it.each(['waiting', 'active', 'delayed', 'waiting-children', 'prioritized'])(
      'is left alone when it is %s: it is the live job of this invoice',
      async (state) => {
        const job = finishedJob(state);
        queue.getJob.mockResolvedValue(job);

        await service.enqueue('inv-1');

        expect(job.remove).not.toHaveBeenCalled();
        // The add still happens: BullMQ itself ignores a duplicated job id.
        expect(queue.add).toHaveBeenCalledTimes(1);
      },
    );
  });

  it('writes nothing and moves nothing when the enqueue succeeds', async () => {
    await service.enqueue('inv-1');

    expect(createTraceService.main).not.toHaveBeenCalled();
    expect(stateMover.moveTo).not.toHaveBeenCalled();
  });

  describe('a failed enqueue', () => {
    beforeEach(() => {
      queue.add.mockRejectedValue(new Error('redis down'));
    });

    it('moves the invoice to ERROR adding SEND_ERP_ERROR and writes a SEND_FAILED trace of kind ENQUEUE in the same transaction', async () => {
      await service.enqueue('inv-1');

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'ERROR',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['SEND_ERP_ERROR'] } },
      );
      expect(createTraceService.main).toHaveBeenCalledTimes(1);
      expect(createTraceService.main).toHaveBeenCalledWith(
        expect.objectContaining({
          purchaseInvoiceHeaderId: 'inv-1',
          eventType: BusinessPartnerPortalPurchaseInvoiceTraceEventTypeEnum.SEND_FAILED,
          accountId: null,
          detail: { kind: 'ENQUEUE', error: { name: 'Error', message: 'redis down' } },
        }),
        txMeta,
      );
    });

    it('also fails visibly when the lookup of the existing job fails', async () => {
      queue.add.mockResolvedValue(undefined);
      queue.getJob.mockRejectedValue(new Error('redis down'));

      await service.enqueue('inv-1');

      expect(stateMover.moveTo).toHaveBeenCalledWith(
        'inv-1',
        'ERROR',
        undefined,
        expect.any(Function),
        { issueChanges: { add: ['SEND_ERP_ERROR'] } },
      );
      expect(queue.add).not.toHaveBeenCalled();
    });

    it('does not throw, even when the compensation fails too: the caller already committed', async () => {
      stateMover.moveTo.mockRejectedValue(new Error('database down'));

      await expect(service.enqueue('inv-1')).resolves.toBeUndefined();
    });
  });
});
