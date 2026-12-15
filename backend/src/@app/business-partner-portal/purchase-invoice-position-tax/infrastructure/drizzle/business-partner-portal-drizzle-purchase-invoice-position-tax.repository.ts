/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalPurchaseInvoicePositionTax,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxesInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoicePositionTaxTable } from '@app/business-partner-portal/purchase-invoice-position-tax/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-tax.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePurchaseInvoicePositionTaxRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPurchaseInvoicePositionTaxTable.$inferSelect,
  BusinessPartnerPortalPurchaseInvoicePositionTax,
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoicePositionTaxTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoicePositionTax';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoicePositionTax';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
