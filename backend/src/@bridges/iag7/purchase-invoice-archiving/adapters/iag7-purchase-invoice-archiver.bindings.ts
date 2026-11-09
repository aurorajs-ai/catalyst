import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import type { Provider } from '@nestjs/common';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';

/**
 * The ready binding of the IAG7 archiver: an installation that archives to the file storage of each
 * legal entity spreads it in `@config/business-partner-portal` in place of the product's
 * empty-adapter binding. It needs no environment variable and seeds nothing: the file storage is a
 * `tools` catalog row the legal entity points to.
 */
export const iag7PurchaseInvoiceArchiverBindings: Provider[] = [
  Iag7PurchaseInvoiceArchiverAdapter,
  {
    provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
    useExisting: Iag7PurchaseInvoiceArchiverAdapter,
  },
];
