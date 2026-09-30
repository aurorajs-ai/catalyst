/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownDto } from './dto/business-partner-portal-create-purchase-invoice-tax-breakdown.dto.js';
export { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from './dto/business-partner-portal-purchase-invoice-tax-breakdown.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdDto } from './dto/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.dto.js';
export { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsDto } from './dto/business-partner-portal-update-purchase-invoice-tax-breakdowns.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownController,
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownResolver,
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownController } from './controllers/business-partner-portal-create-purchase-invoice-tax-breakdown.controller.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdController } from './controllers/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.controller.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController } from './controllers/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.controller.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController } from './controllers/business-partner-portal-find-purchase-invoice-tax-breakdown.controller.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController } from './controllers/business-partner-portal-get-purchase-invoice-tax-breakdowns.controller.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController } from './controllers/business-partner-portal-paginate-purchase-invoice-tax-breakdowns.controller.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdController } from './controllers/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownResolver } from './resolvers/business-partner-portal-create-purchase-invoice-tax-breakdown.resolver.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdResolver } from './resolvers/business-partner-portal-delete-purchase-invoice-tax-breakdown-by-id.resolver.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver } from './resolvers/business-partner-portal-find-purchase-invoice-tax-breakdown-by-id.resolver.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver } from './resolvers/business-partner-portal-find-purchase-invoice-tax-breakdown.resolver.js';
import { BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver } from './resolvers/business-partner-portal-get-purchase-invoice-tax-breakdowns.resolver.js';
import { BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver } from './resolvers/business-partner-portal-paginate-purchase-invoice-tax-breakdowns.resolver.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdResolver } from './resolvers/business-partner-portal-update-purchase-invoice-tax-breakdown-by-id.resolver.js';

export const BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiControllers = [
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownController,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdController,
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdController,
];

export const BusinessPartnerPortalPurchaseInvoiceTaxBreakdownApiResolvers = [
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownResolver,
  BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalGetPurchaseInvoiceTaxBreakdownsResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownResolver,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdResolver,
  BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdResolver,
];
