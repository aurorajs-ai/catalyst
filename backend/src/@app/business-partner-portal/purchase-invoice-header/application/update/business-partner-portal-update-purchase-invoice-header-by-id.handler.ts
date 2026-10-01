/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceHeader,
  BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema } from '@app/business-partner-portal/purchase-invoice-header/domain/index.js';
// #region customizations
import {
  BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
  businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable,
} from '@app/business-partner-portal/purchase-invoice-header/shared/index.js';
// #endregion
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    // #region customizations
    private readonly paymentMethodService: BusinessPartnerPortalPurchaseInvoiceHeaderPaymentMethodService,
    // #endregion
  ) {}

  @EmitEvent('businessPartnerPortal.purchaseInvoiceHeader.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalPurchaseInvoiceHeaderFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeader> {
    const purchaseInvoiceHeader = await this.findByIdService.main(
      payload.id,
      // #region customizations
      // The edition lock reads the category of the current state, so the read asks for it.
      {
        ...constraint,
        relations: { ...constraint?.relations, state: { relations: { category: true } } },
      },
      // #endregion
      handlerMeta,
    );

    if (!purchaseInvoiceHeader) {
      throw new NotFoundException(
        `BusinessPartnerPortalPurchaseInvoiceHeader with id: ${payload.id}, not found`,
      );
    }

    // #region customizations
    // An invoice sent to SAP or archived is no longer editable.
    businessPartnerPortalAssertPurchaseInvoiceHeaderIsEditable(purchaseInvoiceHeader);

    // Only when the payload carries paymentMethodId: an update without it does not re-check.
    if (payload.paymentMethodId !== undefined) {
      await this.paymentMethodService.assertPaymentMethodIsOutgoing(
        payload.paymentMethodId,
        handlerMeta,
      );
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, purchaseInvoiceHeader);
    await this.updateByIdService.main(
      {
        ...dataToUpdate,
        id: payload.id,
      },
      constraint,
      handlerMeta,
    );

    return await this.findByIdService.main(payload.id, constraint, handlerMeta);
  }
}
