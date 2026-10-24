import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceProcessingService } from './business-partner-portal-purchase-invoice-processing.service.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingWorker } from './business-partner-portal-purchase-invoice-processing.worker.js';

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
    await worker.process({ data: { invoiceId: 'inv-1' } } as never);

    expect(processing.main).toHaveBeenCalledWith('inv-1');
  });

  it('lets a failure reach BullMQ, which records the job as failed', async () => {
    processing.main.mockRejectedValue(new Error('tax lookup failed'));

    await expect(worker.process({ data: { invoiceId: 'inv-1' } } as never)).rejects.toThrow(
      'tax lookup failed',
    );
  });
});
