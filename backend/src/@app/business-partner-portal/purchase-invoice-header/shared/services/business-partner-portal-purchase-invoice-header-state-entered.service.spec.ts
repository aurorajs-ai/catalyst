import { BusinessPartnerPortalExtractionStepTwoProducerService } from '@app/business-partner-portal/shared/extraction-step-two/business-partner-portal-extraction-step-two-producer.service.js';
import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { BusinessPartnerPortalPurchaseInvoiceProcessingProducerService } from '@app/business-partner-portal/shared/purchase-invoice-processing/business-partner-portal-purchase-invoice-processing-producer.service.js';
import { BusinessPartnerPortalPurchaseInvoiceSendProducerService } from '@app/business-partner-portal/shared/purchase-invoice-sending/business-partner-portal-purchase-invoice-send-producer.service.js';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService', () => {
  const noticeService = { notify: vi.fn() };
  const stepTwoProducer = { enqueue: vi.fn() };
  const sendProducer = { enqueue: vi.fn() };
  const processingProducer = { enqueue: vi.fn() };
  const eventEmitter = { emit: vi.fn() };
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
    issues: [] as string[],
  };
  const noticeInvoice = {
    invoiceNumber: 'PINV-2026-0001',
    supplierLegalName: 'ACME SL',
    supplierTin: 'B12345678',
    invoiceDate: '2026-09-01',
    totalAmount: 120.5,
    currencyCode: 'EUR',
  };
  const withIssues = (...issues: string[]) => ({ ...invoice, issues });
  const noticeTypes = () => noticeService.notify.mock.calls.map(([call]) => call.noticeType);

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
    sendProducer.enqueue.mockResolvedValue(undefined);
    processingProducer.enqueue.mockResolvedValue(undefined);

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
        {
          provide: BusinessPartnerPortalExtractionStepTwoProducerService,
          useValue: stepTwoProducer,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceSendProducerService,
          useValue: sendProducer,
        },
        {
          provide: BusinessPartnerPortalPurchaseInvoiceProcessingProducerService,
          useValue: processingProducer,
        },
      ],
    }).compile();

    service = moduleRef.get(BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService);
  });

  describe('approval', () => {
    it('announces the invoice that entered APPROVED, and still enqueues its send', async () => {
      await service.main(invoice, state('APPROVED', 'READY_TO_SEND'));

      expect(eventEmitter.emit.mock.calls).toEqual([
        ['businessPartnerPortal.purchaseInvoiceHeader.approved', { invoiceId: 'inv-1' }],
      ]);
      expect(sendProducer.enqueue).toHaveBeenCalledWith('inv-1');
    });

    it('announces nothing for another state, also one that is ready to send', async () => {
      await service.main(invoice, state('CLIENT_READY', 'READY_TO_SEND'));
      await service.main(invoice, state('IN_REVIEW', 'REVIEW'));

      expect(eventEmitter.emit).not.toHaveBeenCalled();
    });
  });

  describe('jobs', () => {
    it('enqueues the step 2 job with the invoice id when EXTENDING is entered, even without a legal entity', async () => {
      await service.main({ ...invoice, legalEntityId: null }, state('EXTENDING', 'ENTRY'));

      expect(stepTwoProducer.enqueue).toHaveBeenCalledTimes(1);
      expect(stepTwoProducer.enqueue).toHaveBeenCalledWith('inv-1');
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('enqueues the processing job with the invoice id when EXTRACTED is entered, even without a legal entity', async () => {
      await service.main({ ...invoice, legalEntityId: null }, state('EXTRACTED', 'ENTRY'));

      expect(processingProducer.enqueue).toHaveBeenCalledTimes(1);
      expect(processingProducer.enqueue).toHaveBeenCalledWith('inv-1');
      expect(stepTwoProducer.enqueue).not.toHaveBeenCalled();
      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it.each([
      ['APPROVED', 'READY_TO_SEND'],
      // A client-configured state: the trigger is the category, never a fixed state code.
      ['READY_FOR_ERP', 'READY_TO_SEND'],
    ])(
      'enqueues the send with the invoice id when %s (category %s) is entered',
      async (code, categoryCode) => {
        await service.main(invoice, state(code, categoryCode));

        expect(sendProducer.enqueue).toHaveBeenCalledTimes(1);
        expect(sendProducer.enqueue).toHaveBeenCalledWith('inv-1');
        expect(noticeService.notify).not.toHaveBeenCalled();
      },
    );

    it('enqueues the send even when the invoice has no legal entity: the send job rejects it visibly', async () => {
      await service.main({ ...invoice, legalEntityId: null }, state('APPROVED', 'READY_TO_SEND'));

      expect(sendProducer.enqueue).toHaveBeenCalledWith('inv-1');
    });

    it.each([
      ['RECEIVED', 'ENTRY'],
      ['PROCESSING', 'ENTRY'],
      ['BLOCKED', 'WAITING'],
      ['SENT', 'SENT'],
      ['ARCHIVED', 'ARCHIVED'],
      ['ERROR', 'ERROR'],
    ])(
      'enqueues no job and sends no notice when %s (category %s) is entered',
      async (code, categoryCode) => {
        await service.main(invoice, state(code, categoryCode));

        expect(stepTwoProducer.enqueue).not.toHaveBeenCalled();
        expect(processingProducer.enqueue).not.toHaveBeenCalled();
        expect(sendProducer.enqueue).not.toHaveBeenCalled();
        expect(noticeService.notify).not.toHaveBeenCalled();
      },
    );
  });

  describe('entering IN_REVIEW', () => {
    const enterReview = (...issues: string[]) =>
      service.main(withIssues(...issues), state('IN_REVIEW', 'REVIEW'));

    it('sends INVOICE_IN_REVIEW, with the invoice, to the legal entity when no issue has its own notice', async () => {
      await enterReview('TAX_ERROR');

      expect(noticeService.notify).toHaveBeenCalledTimes(1);
      expect(noticeService.notify).toHaveBeenCalledWith({
        legalEntityId: 'le-1',
        noticeType: 'INVOICE_IN_REVIEW',
        invoice: noticeInvoice,
      });
    });

    it('sends INVOICE_IN_REVIEW for an invoice with no issue at all', async () => {
      await enterReview();

      expect(noticeTypes()).toEqual(['INVOICE_IN_REVIEW']);
    });

    it.each([
      ['WITHOUT_SUPPLIER', 'BLOCKED_WITHOUT_SUPPLIER'],
      ['DUPLICATED', 'DUPLICATE_INVOICE'],
      ['SUPPLIER_TIN_MISMATCH', 'SUPPLIER_TIN_MISMATCH'],
    ])('sends %s as %s and not INVOICE_IN_REVIEW', async (issue, noticeType) => {
      await enterReview(issue);

      expect(noticeTypes()).toEqual([noticeType]);
    });

    it('sends one notice per issue that has its own, and no INVOICE_IN_REVIEW', async () => {
      await enterReview('TAX_ERROR', 'WITHOUT_SUPPLIER', 'DUPLICATED');

      expect(noticeTypes().sort()).toEqual(['BLOCKED_WITHOUT_SUPPLIER', 'DUPLICATE_INVOICE']);
    });

    it('sends nothing when the invoice has no legal entity (no contacts to notify)', async () => {
      await service.main(
        { ...withIssues('DUPLICATED'), legalEntityId: null },
        state('IN_REVIEW', 'REVIEW'),
      );

      expect(noticeService.notify).not.toHaveBeenCalled();
    });
  });

  describe('entering ERROR', () => {
    const enterError = (...issues: string[]) =>
      service.main(withIssues(...issues), state('ERROR', 'ERROR'));

    it('sends SAP_SEND_ERROR with the invoice when the invoice holds SEND_ERP_ERROR', async () => {
      await enterError('SEND_ERP_ERROR');

      expect(noticeService.notify).toHaveBeenCalledTimes(1);
      expect(noticeService.notify).toHaveBeenCalledWith({
        legalEntityId: 'le-1',
        noticeType: 'SAP_SEND_ERROR',
        invoice: noticeInvoice,
      });
    });

    it('sends no notice for TIMEOUT', async () => {
      await enterError('TIMEOUT');

      expect(noticeService.notify).not.toHaveBeenCalled();
    });

    it('sends no SAP_SEND_ERROR when the invoice has no legal entity', async () => {
      await service.main(
        { ...withIssues('SEND_ERP_ERROR'), legalEntityId: null },
        state('ERROR', 'ERROR'),
      );

      expect(noticeService.notify).not.toHaveBeenCalled();
    });
  });
});
