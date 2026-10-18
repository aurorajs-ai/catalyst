/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
// #region customizations
// Leaf import, not the `shared` barrel: the edition service reaches the identification services, and
// a barrel import would close the require cycle documented in shared/purchase-invoice-extraction/index.ts.
import { BusinessPartnerPortalPurchaseInvoiceHeaderEditionService } from '@app/business-partner-portal/purchase-invoice-header/shared/services/business-partner-portal-purchase-invoice-header-edition.service.js';
import type { AuthenticatedAccount } from '@aurora/modules/authentication/domain/ports/index.js';
// #endregion
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  QueryStatement,
  type DrizzleDatabaseLike,
} from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    // #region customizations
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: DrizzleDatabaseLike,
    private readonly editionService: BusinessPartnerPortalPurchaseInvoiceHeaderEditionService,
    // #endregion
  ) {}

  /**
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-006
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-007
   * @rule BR-BPP-PURCHASE-INVOICE-HEADER-024
   */
  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    constraint?: QueryStatement,
    // #region customizations
    // `currentAccount` is the user of a manual assignment, recorded in its copy trace line.
    handlerMeta?: HandlerMeta & { currentAccount?: AuthenticatedAccount },
    // #endregion
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const { customFieldValues, ...basePayload } = payload;
    const invoice = await this.editionService.loadEditable(payload.id, constraint, handlerMeta);
    // Update-by-id never reports a supplier selection: only a changed id copies the master data.
    const prepared = await this.editionService.prepare({
      invoice,
      payload: basePayload,
      handlerMeta,
    });

    // One transaction: the row, the copy trace lines and the custom field values commit together,
    // so the rules evaluation after it sees the values this save wrote.
    await this.db.transaction(async (tx) => {
      await this.editionService.persist(prepared, {
        customFieldValues,
        constraint,
        handlerMeta,
        tx,
      });
    });

    return (await this.editionService.afterCommit(prepared, { constraint, handlerMeta })).invoice;
  }
}
