import { BusinessPartnerPortalNoticeNotificationService } from '@app/business-partner-portal/shared/index.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService } from './business-partner-portal-purchase-invoice-header-state-entered.service.js';

describe('BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService', () => {
  const noticeService = { notify: vi.fn() };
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

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalPurchaseInvoiceHeaderStateEnteredService,
        { provide: BusinessPartnerPortalNoticeNotificationService, useValue: noticeService },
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

  it('skips the notice when the invoice has no legal entity (no contacts to notify)', async () => {
    await service.main({ ...invoice, legalEntityId: null }, state('IN_REVIEW', 'REVIEW'));

    expect(noticeService.notify).not.toHaveBeenCalled();
  });
});
