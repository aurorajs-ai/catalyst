/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTraceInput,
  BusinessPartnerPortalPurchaseInvoiceTrace,
  BusinessPartnerPortalUpdatePurchaseInvoiceTraceByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTracesInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoiceTraceTable } from '@app/business-partner-portal/purchase-invoice-trace/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-trace.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePurchaseInvoiceTraceRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPurchaseInvoiceTraceTable.$inferSelect,
  BusinessPartnerPortalPurchaseInvoiceTrace,
  BusinessPartnerPortalCreatePurchaseInvoiceTraceInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTraceByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceTracesInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoiceTraceTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoiceTrace';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoiceTrace';
  }
}
