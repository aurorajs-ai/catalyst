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
import { businessPartnerPortalPurchaseInvoicePositionCustomFieldValueTable } from '@app/business-partner-portal/purchase-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position-custom-field-value.schema.js';
import { businessPartnerPortalPurchaseInvoicePositionTable } from '@app/business-partner-portal/purchase-invoice-position/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-position.schema.js';
import {
  AuditingSideEffectEvent,
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  LiteralObject,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { getColumns } from 'drizzle-orm';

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

  private customFieldValueAudit() {
    return {
      aggregateName: 'BusinessPartnerPortalPurchaseInvoicePositionCustomFieldValue',
      columns: Object.keys(
        getColumns(businessPartnerPortalPurchaseInvoicePositionCustomFieldValueTable),
      ),
      auditing: {
        writer: this.auditingWriter,
        excludedFields: [],
        maskedFields: ['valueEncrypted'],
      },
    };
  }

  // hook called before delete aggregates — records the audited rows the delete cascades
  async deletingAggregateHook(
    readModels: () => Promise<
      (typeof businessPartnerPortalPurchaseInvoicePositionTable.$inferSelect)[]
    >,
    deleteOptions?: LiteralObject,
  ): Promise<void> {
    const ids = (await readModels()).map((model) => model.id);
    if (ids.length === 0) return;
    const connection = this.getConnection(deleteOptions);
    const customFieldValues =
      await connection.query.businessPartnerPortalPurchaseInvoicePositionCustomFieldValue.findMany({
        where: { purchaseInvoicePositionId: { in: ids } },
      });
    await this.recordPivotLinks(
      this.customFieldValueAudit(),
      AuditingSideEffectEvent.BULK_DELETED,
      customFieldValues,
      deleteOptions,
    );
  }
}
