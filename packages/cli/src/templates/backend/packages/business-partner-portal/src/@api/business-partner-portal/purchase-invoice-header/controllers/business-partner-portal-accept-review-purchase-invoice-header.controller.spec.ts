import { BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderController } from './business-partner-portal-accept-review-purchase-invoice-header.controller.js';

describe('BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderController', () => {
  const handler = { main: vi.fn() };
  const account = { id: 'account-1', roles: [] };

  it('is protected by the own acceptReview permission, not the generic update one', () => {
    expect(
      Reflect.getMetadata(
        'permissions',
        BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderController,
      ),
    ).toEqual(['businessPartnerPortal.purchaseInvoiceHeader.acceptReview']);
  });

  it('forwards the current account to the handler: the roles of the edge are checked against it', async () => {
    handler.main.mockResolvedValue({ id: 'inv-1' });
    const controller = new BusinessPartnerPortalAcceptReviewPurchaseInvoiceHeaderController(
      handler as never,
    );

    const result = await controller.main({ id: 'inv-1' }, account as never, 'Europe/Madrid');

    expect(handler.main).toHaveBeenCalledWith(
      { id: 'inv-1' },
      expect.objectContaining({ currentAccount: account, timezone: 'Europe/Madrid' }),
    );
    expect(result).toEqual({ id: 'inv-1' });
  });
});
