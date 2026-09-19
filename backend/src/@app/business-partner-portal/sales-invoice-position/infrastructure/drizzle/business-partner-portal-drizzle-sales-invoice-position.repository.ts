/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoicePositionInput,
  BusinessPartnerPortalSalesInvoicePosition,
  BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput,
  BusinessPartnerPortalUpdateSalesInvoicePositionsInput,
} from '@api/graphql.js';
import { businessPartnerPortalSalesInvoicePositionTable } from '@app/business-partner-portal/sales-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-sales-invoice-position.schema.js';
import {
  AuditingRunner,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzleSalesInvoicePositionRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalSalesInvoicePositionTable.$inferSelect,
  BusinessPartnerPortalSalesInvoicePosition,
  BusinessPartnerPortalCreateSalesInvoicePositionInput,
  BusinessPartnerPortalUpdateSalesInvoicePositionByIdInput,
  BusinessPartnerPortalUpdateSalesInvoicePositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    public readonly auditingRunner: AuditingRunner,
  ) {
    super();
    this.table = businessPartnerPortalSalesInvoicePositionTable;
    this.queryKey = 'businessPartnerPortalSalesInvoicePosition';
    this.aggregateName = 'BusinessPartnerPortalSalesInvoicePosition';
  }
}
