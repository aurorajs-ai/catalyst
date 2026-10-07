import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { FiscalPurchaseTaxReaderAdapter } from '@bridges/fiscal/tax/adapters/index.js';
import { Provider } from '@nestjs/common';

export const businessPartnerPortalPurchaseTaxReaderBridge: Provider = {
  provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  useExisting: FiscalPurchaseTaxReaderAdapter,
};
