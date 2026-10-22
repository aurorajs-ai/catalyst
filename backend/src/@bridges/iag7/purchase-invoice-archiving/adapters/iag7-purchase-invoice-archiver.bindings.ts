import { Iag7SftpClient } from '@app/iag7/sftp/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER } from '@bridges/business-partner-portal/purchase-invoice-archiving/index.js';
import type { Provider } from '@nestjs/common';
import { Iag7PurchaseInvoiceArchiverAdapter } from './iag7-purchase-invoice-archiver.adapter.js';
import { Iag7SftpCustomFieldSeeder } from './iag7-sftp-custom-field.seeder.js';

/**
 * The ready binding of the SFTP adapter: an installation that archives to the SFTP of each legal
 * entity spreads it in `@config/business-partner-portal` in place of the product's empty-adapter
 * binding. It needs no environment variable (the settings are custom fields of the legal entity) and
 * seeds the SFTP custom field group when the application boots.
 */
export const iag7SftpPurchaseInvoiceArchiverBindings: Provider[] = [
  Iag7SftpClient,
  Iag7PurchaseInvoiceArchiverAdapter,
  {
    provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_ARCHIVER,
    useExisting: Iag7PurchaseInvoiceArchiverAdapter,
  },
  Iag7SftpCustomFieldSeeder,
];
