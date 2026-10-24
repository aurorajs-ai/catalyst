import { BusinessPartnerPortalReprocessPurchaseInvoiceHeaderResolver } from './business-partner-portal-reprocess-purchase-invoice-header.resolver.js';

describe('BusinessPartnerPortalReprocessPurchaseInvoiceHeaderResolver', () => {
  const handler = { main: vi.fn() };
  const account = { id: 'account-1', roles: [] };

  it('is protected by the own reprocess permission, not the generic update one', () => {
    expect(
      Reflect.getMetadata(
        'permissions',
        BusinessPartnerPortalReprocessPurchaseInvoiceHeaderResolver,
      ),
    ).toEqual(['businessPartnerPortal.purchaseInvoiceHeader.reprocess']);
  });

  it('forwards the current account to the handler: the roles of the edge are checked against it', async () => {
    handler.main.mockResolvedValue({ id: 'inv-1' });
    const resolver = new BusinessPartnerPortalReprocessPurchaseInvoiceHeaderResolver(
      handler as never,
    );

    const result = await resolver.main({ id: 'inv-1' }, account as never, 'Europe/Madrid');

    expect(handler.main).toHaveBeenCalledWith(
      { id: 'inv-1' },
      expect.objectContaining({ currentAccount: account, timezone: 'Europe/Madrid' }),
    );
    expect(result).toEqual({ id: 'inv-1' });
  });
});
