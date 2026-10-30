import { businessPartnerPortalRoutes } from './business-partner-portal.routes';
import PurchaseInvoiceHeaderDetailComponent from './purchase-invoice-header/features/purchase-invoice-header-detail.component';

describe('businessPartnerPortalRoutes: purchase-invoice-header', () => {
  const paths = businessPartnerPortalRoutes.map(({ path }) => path);

  it('opens the review screen on edit/:id, with the detail component in edit mode', async () => {
    const route = businessPartnerPortalRoutes.find(
      ({ path }) => path === 'purchase-invoice-header/edit/:id',
    );

    expect(route?.data).toEqual({ mode: 'edit' });
    expect(await route?.loadComponent?.()).toMatchObject({
      default: PurchaseInvoiceHeaderDetailComponent,
    });
  });

  it('has no route to create an invoice by hand', () => {
    expect(paths.filter((path) => path?.startsWith('purchase-invoice-header'))).toEqual([
      'purchase-invoice-header',
      'purchase-invoice-header/edit/:id',
    ]);
    expect(paths).not.toContain('purchase-invoice-header/new');
  });
});
