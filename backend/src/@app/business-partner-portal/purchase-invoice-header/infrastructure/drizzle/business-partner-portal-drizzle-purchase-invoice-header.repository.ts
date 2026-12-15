/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeadersInput,
} from '@api/graphql.js';
import { businessPartnerPortalPurchaseInvoiceHeaderTable } from '@app/business-partner-portal/purchase-invoice-header/infrastructure/drizzle/business-partner-portal-drizzle-purchase-invoice-header.schema.js';
import {
  AuditingWriter,
  DRIZZLE_CONNECTION,
  DrizzleCatalystRepository,
  DrizzleCriteria,
  type DrizzleDatabaseLike,
  type LiteralObject,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';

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
    private readonly auditingWriter: AuditingWriter,
  ) {
    super();
    this.table = businessPartnerPortalPurchaseInvoiceHeaderTable;
    this.queryKey = 'businessPartnerPortalPurchaseInvoiceHeader';
    this.aggregateName = 'BusinessPartnerPortalPurchaseInvoiceHeader';
    this.auditing = {
      writer: this.auditingWriter,
      excludedFields: [],
      maskedFields: [],
    };
  }

  // #region customizations
  /**
   * Reads one invoice by id with `SELECT ... FOR UPDATE`, so a concurrent move of the same invoice
   * waits until the caller's transaction ends. Pass `options.transaction`: outside a transaction the
   * lock is released as soon as the statement returns. Returns `undefined` when the row is gone.
   *
   * Manually maintained.
   */
  async findByIdForUpdate(
    id: string,
    options?: LiteralObject,
  ): Promise<typeof businessPartnerPortalPurchaseInvoiceHeaderTable.$inferSelect | undefined> {
    const [row] = await this.getConnection(options)
      .select()
      .from(businessPartnerPortalPurchaseInvoiceHeaderTable)
      .where(eq(businessPartnerPortalPurchaseInvoiceHeaderTable.id, id))
      .for('update');

    return row;
  }
  // #endregion
}
