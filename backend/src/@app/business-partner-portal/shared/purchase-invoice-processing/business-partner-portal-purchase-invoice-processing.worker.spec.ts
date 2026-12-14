import { RequestContext, RequestContextEnvelopeMissingError } from '@aurorajs.dev/core-back';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceProcessingService } from './business-partner-portal-purchase-invoice-processing.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from './business-partner-portal-purchase-invoice-processing.worker.js';

const JOB_ENVELOPE = {
  correlationId: 'corr-job',
  actor: { kind: 'account', id: 'account-job' },
  impersonatedBy: null,
  tenants: ['tenant-job'],
} as const;

describe('BusinessPartnerPortalPurchaseInvoiceProcessingWorker', () => {
  const processing = { main: vi.fn() };
  let worker: BusinessPartnerPortalPurchaseInvoiceProcessingWorker;

  beforeEach(async () => {
    vi.clearAllMocks();
    processing.main.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceProcessingWorker,
        { provide: BusinessPartnerPortalPurchaseInvoiceProcessingService, useValue: processing },
      ],
    }).compile();

    worker = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceProcessingWorker);
  });

  it('processes the invoice of the job payload', async () => {
    await worker.process({ data: { invoiceId: 'inv-1', __requestContext: JOB_ENVELOPE } } as never);

    expect(processing.main).toHaveBeenCalledWith('inv-1');
  });

  it('lets a failure reach BullMQ, which records the job as failed', async () => {
    processing.main.mockRejectedValue(new Error('tax lookup failed'));

    await expect(
      worker.process({ data: { invoiceId: 'inv-1', __requestContext: JOB_ENVELOPE } } as never),
    ).rejects.toThrow('tax lookup failed');
  });

  describe('request context', () => {
    it('runs the processing inside the context of the job envelope', async () => {
      const observed: unknown[] = [];
      processing.main.mockImplementation(async () => {
        observed.push({
          correlationId: RequestContext.correlationId,
          actor: RequestContext.actor,
          impersonatedBy: RequestContext.impersonatedBy,
          tenants: [...RequestContext.tenants],
        });
      });

      await worker.process({
        data: { invoiceId: 'inv-1', __requestContext: JOB_ENVELOPE },
      } as never);

      expect(observed).toEqual([
        {
          correlationId: 'corr-job',
          actor: { kind: 'account', id: 'account-job' },
          impersonatedBy: null,
          tenants: ['tenant-job'],
        },
      ]);
    });

    it('rejects a job without envelope and never calls the processing', async () => {
      await expect(worker.process({ data: { invoiceId: 'inv-1' } } as never)).rejects.toThrow(
        RequestContextEnvelopeMissingError,
      );

      expect(processing.main).not.toHaveBeenCalled();
    });
  });
});
