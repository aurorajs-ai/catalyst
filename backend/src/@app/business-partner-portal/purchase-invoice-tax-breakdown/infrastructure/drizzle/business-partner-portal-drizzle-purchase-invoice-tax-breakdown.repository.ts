/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoiceTaxBreakdownTable } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-tax-breakdown.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePurchaseInvoiceTaxBreakdownRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPurchaseInvoiceTaxBreakdownTable.$inferSelect,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdown,
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoiceTaxBreakdownTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoiceTaxBreakdown';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoiceTaxBreakdown';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
