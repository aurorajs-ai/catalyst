import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService', () => {
  const noticeService = { notify: vi.fn() };
  const stepTwoProducer = { enqueue: vi.fn() };
  let service: BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService;

  const invoice = {
    id: 'inv-1',
    invoiceNumber: 'PINV-2026-0001',
    legalEntityId: 'le-1',
    supplierLegalName: 'ACME SL',
    supplierTin: 'B12345678',
    invoiceDate: '2026-09-01',
    totalAmount: 120.5,
    currencyCode: 'EUR',
  };

  const state = (code: string, categoryCode: string) => ({
    id: 'state-1',
    code,
    name: code,
    color: null,
    categoryCode,
    isInitial: false,
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    noticeService.notify.mockResolvedValue(undefined);
    stepTwoProducer.enqueue.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        {
          provide: BusinessPartnerPortalExtractionStepTwoProducerService,
          useValue: stepTwoProducer,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService);
  });

  it('emits INVOICE_IN_REVIEW to the legal entity, with the invoice, when a REVIEW state is entered', async () => {
    await service.main(invoice, state('IN_REVIEW', 'REVIEW'));

    expect(noticeService.notify).toHaveBeenCalledTimes(1);
    expect(noticeService.notify).toHaveBeenCalledWith({
      legalEntityId: 'le-1',
      noticeType: 'INVOICE_IN_REVIEW',
      invoice: {
        invoiceNumber: 'PINV-2026-0001',
        supplierLegalName: 'ACME SL',
        supplierTin: 'B12345678',
        invoiceDate: '2026-09-01',
        totalAmount: 120.5,
        currencyCode: 'EUR',
      },
    });
  });

  it.each(['DUPLICATE', 'BLOCKED_WITHOUT_SUPPLIER'])(
    'does not emit INVOICE_IN_REVIEW for %s: that state has its own notice',
    async (code) => {
      await service.main(invoice, state(code, 'REVIEW'));

      expect(noticeService.notify).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['EXTRACTED', 'ENTRY'],
    ['HELD', 'WAITING'],
    ['READY_TO_SEND', 'READY_TO_SEND'],
    ['SENT_TO_SAP', 'SENT'],
    ['SEND_ERROR', 'ERROR'],
    ['ARCHIVED', 'ARCHIVED'],
  ])('does not emit for %s (category %s)', async (code, categoryCode) => {
    await service.main(invoice, state(code, categoryCode));

    expect(noticeService.notify).not.toHaveBeenCalled();
  });

  describe('extraction step 2 states', () => {
    it('enqueues the step 2 job with the invoice id when EXTENSION_IN_PROGRESS is entered', async () => {
      await service.main(invoice, state('EXTENSION_IN_PROGRESS', 'ENTRY'));

      expect(stepTwoProducer.enqueue).toHaveBeenCalledTimes(1);
      expect(stepTwoProducer.enqueue).toHaveBeenCalledWith('inv-1');
    });

    it('sends no notice while step 2 runs: the invoice is not in review', async () => {
      await service.main(invoice, state('EXTENSION_IN_PROGRESS', 'ENTRY'));

      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('emits INVOICE_IN_REVIEW, and enqueues nothing, when EXTENSION_FAILED is entered', async () => {
      await service.main(invoice, state('EXTENSION_FAILED', 'REVIEW'));

      expect(noticeService.notify).toHaveBeenCalledTimes(1);
      expect(noticeService.notify).toHaveBeenCalledWith(
        expect.objectContaining({ noticeType: 'INVOICE_IN_REVIEW', legalEntityId: 'le-1' }),
      );
      expect(stepTwoProducer.enqueue).not.toHaveBeenCalled();
    });

    it.each([
      ['EXTRACTED', 'ENTRY'],
      ['IN_REVIEW', 'REVIEW'],
      ['HELD', 'WAITING'],
    ])('enqueues nothing when %s is entered', async (code, categoryCode) => {
      await service.main(invoice, state(code, categoryCode));

      expect(stepTwoProducer.enqueue).not.toHaveBeenCalled();
    });

    it('enqueues even when the invoice has no legal entity: step 2 does not need one', async () => {
      await service.main(
        { ...invoice, legalEntityId: null },
        state('EXTENSION_IN_PROGRESS', 'ENTRY'),
      );

      expect(stepTwoProducer.enqueue).toHaveBeenCalledWith('inv-1');
    });
  });

  it('skips the notice when the invoice has no legal entity (no contacts to notify)', async () => {
    await service.main({ ...invoice, legalEntityId: null }, state('IN_REVIEW', 'REVIEW'));

    expect(noticeService.notify).not.toHaveBeenCalled();
  });
});
