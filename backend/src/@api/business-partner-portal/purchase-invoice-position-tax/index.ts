/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalPurchaseInvoicePositionTaxDto } from './dto/business-partner-portal-purchase-invoice-position-tax.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdDto } from './dto/business-partner-portal-update-purchase-invoice-position-tax-by-id.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxesDto } from './dto/business-partner-portal-update-purchase-invoice-position-taxes.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdController,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxController,
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesController,
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxResolver,
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesResolver,
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdController } from './controllers/business-partner-portal-find-purchase-invoice-position-tax-by-id.controller.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxController } from './controllers/business-partner-portal-find-purchase-invoice-position-tax.controller.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesController } from './controllers/business-partner-portal-get-purchase-invoice-position-taxes.controller.js';
import { BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesController } from './controllers/business-partner-portal-paginate-purchase-invoice-position-taxes.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdResolver } from './resolvers/business-partner-portal-find-purchase-invoice-position-tax-by-id.resolver.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxResolver } from './resolvers/business-partner-portal-find-purchase-invoice-position-tax.resolver.js';
import { BusinessPartnerPortalGetPurchaseInvoicePositionTaxesResolver } from './resolvers/business-partner-portal-get-purchase-invoice-position-taxes.resolver.js';
import { BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesResolver } from './resolvers/business-partner-portal-paginate-purchase-invoice-position-taxes.resolver.js';

export const BusinessPartnerPortalPurchaseInvoicePositionTaxApiControllers = [
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesController,
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesController,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdController,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxController,
];

export const BusinessPartnerPortalPurchaseInvoicePositionTaxApiResolvers = [
  BusinessPartnerPortalPaginatePurchaseInvoicePositionTaxesResolver,
  BusinessPartnerPortalGetPurchaseInvoicePositionTaxesResolver,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoicePositionTaxResolver,
];
