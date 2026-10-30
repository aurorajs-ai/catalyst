import { FiscalPurchaseTaxReaderAdapter } from '@bridges/business-partner-portal/purchase-tax/adapters/index.js';
import { BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER } from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Provider } from '@nestjs/common';

export const businessPartnerPortalPurchaseTaxReaderBridge: Provider = {
  provide: BUSINESS_PARTNER_PORTAL_PURCHASE_TAX_READER,
  useExisting: FiscalPurchaseTaxReaderAdapter,
};
