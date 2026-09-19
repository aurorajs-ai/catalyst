/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
  BusinessPartnerPortalSalesInvoiceHeader,
  BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdateSalesInvoiceHeadersInput,
} from '@api/graphql.js';
import { businessPartnerPortalSalesInvoiceHeaderTable } from '@app/business-partner-portal/sales-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-header.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleSalesInvoiceHeaderRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalSalesInvoiceHeaderTable.$inferSelect,
  BusinessPartnerPortalSalesInvoiceHeader,
  BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
  BusinessPartnerPortalUpdateSalesInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdateSalesInvoiceHeadersInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalSalesInvoiceHeaderTable;
    this.queryKey = 'businessPartnerPortalSalesInvoiceHeader';
    this.aggregateName = 'BusinessPartnerPortalSalesInvoiceHeader';
  }
}
