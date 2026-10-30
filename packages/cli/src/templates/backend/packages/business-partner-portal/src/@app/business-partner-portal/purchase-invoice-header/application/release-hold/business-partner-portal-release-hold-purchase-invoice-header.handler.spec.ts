import { BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-hold-releaser.service.js';
import { Test } from '@nestjs/testing';
import { BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler } from './business-partner-portal-release-hold-purchase-invoice-header.handler.js';

describe('BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler', () => {
  const INVOICE_ID = '11111111-1111-4111-8111-111111111111';
  const account = { id: 'account-1', roles: [{ id: 'role-1' }] };
  const released = { id: INVOICE_ID, stateId: 'state-ready' };

  const releaser = { main: vi.fn() };
  let handler: BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler;

  beforeEach(async () => {
    vi.clearAllMocks();
    releaser.main.mockResolvedValue({ isReleased: true, invoice: released });

    const moduleRef = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler,
        {
          provide: BusinessPartnerPortalPurchaseInvoiceHeaderHoldReleaserService,
          useValue: releaser,
        },
      ],
    }).compile();

    handler = moduleRef.get(BusinessPartnerPortalReleaseHoldPurchaseInvoiceHeaderHandler);
  });

  it('releases in MANUAL mode with the current account (never read from the payload) and returns the invoice', async () => {
    const meta = { currentAccount: account, timezone: 'UTC' };

    const result = await handler.main({ id: INVOICE_ID }, meta as never);

    expect(releaser.main).toHaveBeenCalledWith({
      invoiceId: INVOICE_ID,
      isAutomatic: false,
      account,
      handlerMeta: meta,
    });
    expect(result).toBe(released);
  });

  it('lets the 409 of a not-held invoice reach the caller', async () => {
    const conflict = new Error('not held');
    releaser.main.mockRejectedValue(conflict);

    await expect(handler.main({ id: INVOICE_ID }, {} as never)).rejects.toBe(conflict);
  });
});
