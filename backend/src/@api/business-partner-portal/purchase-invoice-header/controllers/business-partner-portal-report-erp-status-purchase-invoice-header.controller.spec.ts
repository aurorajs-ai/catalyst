import { BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderController } from './business-partner-portal-report-erp-status-purchase-invoice-header.controller.js';

describe('BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderController', () => {
  const handler = { main: vi.fn() };
  const account = { id: 'sap-account', roles: [] };

  it('is protected by the own reportErpStatus permission, not the generic update one', () => {
    expect(
      Reflect.getMetadata(
        'permissions',
        BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderController,
      ),
    ).toEqual(['businessPartnerPortal.purchaseInvoiceHeader.reportErpStatus']);
  });

  it('forwards the current account to the handler: the roles of the transition are checked against it', async () => {
    const reported = { id: 'inv-1', erpStatusId: 'state-1', code: 'POSTED' };
    handler.main.mockResolvedValue(reported);
    const controller = new BusinessPartnerPortalReportErpStatusPurchaseInvoiceHeaderController(
      handler as never,
    );

    const result = await controller.main(
      { id: 'inv-1', code: 'POSTED' },
      account as never,
      'Europe/Madrid',
    );

    expect(handler.main).toHaveBeenCalledWith(
      { id: 'inv-1', code: 'POSTED' },
      expect.objectContaining({ currentAccount: account, timezone: 'Europe/Madrid' }),
    );
    expect(result).toBe(reported);
  });
});
