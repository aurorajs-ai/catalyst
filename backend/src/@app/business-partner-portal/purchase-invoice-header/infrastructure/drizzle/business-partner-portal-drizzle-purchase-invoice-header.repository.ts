/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePurchaseInvoiceHeaderRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPurchaseInvoiceHeaderTable.$inferSelect,
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoiceHeaderTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoiceHeader';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoiceHeader';
  }
}
