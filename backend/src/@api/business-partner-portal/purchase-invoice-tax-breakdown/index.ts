/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from './dto/business-partner-portal-purchase-invoice-tax-breakdown.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdDto } from './dto/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsDto } from './dto/business-partner-portal-update-purchase-invoice-tax-breakdowns.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController } from './controllers/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.controller.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController } from './controllers/business-partner-portal-find-purchase-invoice-tax-breakdown.controller.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController } from './controllers/business-partner-portal-get-purchase-invoice-tax-breakdowns.controller.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController } from './controllers/business-partner-portal-paginate-purchase-invoice-tax-breakdowns.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver } from './resolvers/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.resolver.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver } from './resolvers/business-partner-portal-find-purchase-invoice-tax-breakdown.resolver.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver } from './resolvers/business-partner-portal-get-purchase-invoice-tax-breakdowns.resolver.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver } from './resolvers/business-partner-portal-paginate-purchase-invoice-tax-breakdowns.resolver.js';

export const BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiControllers = [
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController,
];

export const BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiResolvers = [
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver,
];
