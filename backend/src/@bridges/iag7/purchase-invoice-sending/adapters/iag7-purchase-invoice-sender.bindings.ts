import { Iag7BtpClient } from '@app/iag7/btp/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import type { Provider } from '@nestjs/common';
import { Iag7PurchaseInvoiceSenderAdapter } from './iag7-purchase-invoice-sender.adapter.js';

/**
 * The ready binding of the BTP adapter: an installation that sends to IAG7's BTP app spreads it in
 * `@config/business-partner-portal` in place of the product's empty-adapter binding. The client is
 * constructed at boot, so the four `IAG7_BTP_*` variables are required as soon as it is bound.
 */
export const iag7BtpPurchaseInvoiceSenderBindings: Provider[] = [
  Iag7BtpClient,
  Iag7PurchaseInvoiceSenderAdapter,
  {
    provide: BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER,
    useExisting: Iag7PurchaseInvoiceSenderAdapter,
  },
];
