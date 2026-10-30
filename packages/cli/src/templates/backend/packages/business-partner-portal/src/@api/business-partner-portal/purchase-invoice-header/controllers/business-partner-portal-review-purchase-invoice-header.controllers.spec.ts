/**
 * The preview and save controllers only parse: they hand the body and the request meta to their
 * handler and return what it returns. `@Auth` is the REAL decorator, so the permission metadata of
 * the class is asserted, and the save forwards `@CurrentAccount()` as `handlerMeta.currentAccount`.
 */
import 'reflect-metadata';

import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderController } from './business-partner-portal-preview-purchase-invoice-header.controller.js';
import { BusinessPartnerPortalSavePurchaseInvoiceHeaderController } from './business-partner-portal-save-purchase-invoice-header.controller.js';

describe('purchase invoice review controllers', () => {
  const payload = { id: 'inv-1' } as never;

  it('the preview endpoint requires the get permission and delegates to the handler with the timezone only', async () => {
    const handler = { main: vi.fn().mockResolvedValue('PREVIEW') };
    const controller = new BusinessPartnerPortalPreviewPurchaseInvoiceHeaderController(
      handler as never,
    );

    const result = await controller.main(payload, 'Europe/Madrid');

    expect(
      Reflect.getMetadata(
        'permissions',
        BusinessPartnerPortalPreviewPurchaseInvoiceHeaderController,
      ),
    ).toEqual(['businessPartnerPortal.purchaseInvoiceHeader.get']);
    expect(handler.main).toHaveBeenCalledWith(payload, { timezone: 'Europe/Madrid' });
    expect(result).toBe('PREVIEW');
  });

  it('the save endpoint requires the update permission and forwards the account, timezone and auditing', async () => {
    const handler = { main: vi.fn().mockResolvedValue('SAVED') };
    const controller = new BusinessPartnerPortalSavePurchaseInvoiceHeaderController(
      handler as never,
    );
    const currentAccount = { id: 'account-1' } as never;
    const auditing = { id: 'audit' } as never;

    const result = await controller.main(payload, currentAccount, 'Europe/Madrid', auditing);

    expect(
      Reflect.getMetadata('permissions', BusinessPartnerPortalSavePurchaseInvoiceHeaderController),
    ).toEqual(['businessPartnerPortal.purchaseInvoiceHeader.update']);
    expect(handler.main).toHaveBeenCalledWith(payload, {
      currentAccount,
      timezone: 'Europe/Madrid',
      repositoryOptions: { auditing },
    });
    expect(result).toBe('SAVED');
  });
});
