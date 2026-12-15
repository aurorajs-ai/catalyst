/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalPurchaseInvoicePosition,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionsInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoicePositionTable } from '@app/business-partner-portal/purchase-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDrizzlePurchaseInvoicePositionRepository extends DrizzleCatalystRepository<
  typeof businessPartnerPortalPurchaseInvoicePositionTable.$inferSelect,
  BusinessPartnerPortalPurchaseInvoicePosition,
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionsInput
> {
  constructor(
    @Inject(DRIZZLE_CONNECTION)
    public readonly db: DrizzleDatabaseLike,
    public readonly criteria: DrizzleCriteria,
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoicePositionTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoicePosition';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoicePosition';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }
}
