/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalCreateSupplierDocumentInput,
  BusinessPartnerPortalSupplierDocument,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
// #region customizations
import {
  BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
  BusinessPartnerPortalSupplierDocumentReceptionService,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
// #endregion
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalCreateSupplierDocumentHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    // #region customizations
    private readonly purchaseInvoiceLinkService: BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
    private readonly receptionService: BusinessPartnerPortalSupplierDocumentReceptionService,
    // #endregion
  ) {}

  @EmitEvent('businessPartnerPortal.supplierDocument.created')
  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalCreateSupplierDocumentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // #region customizations
    // Enforce the supplier-document ↔ purchase-invoice 1:1 link before persist,
    // turning the DB UNIQUE-index violation into a clean ConflictException.
    // No exclusion (this is a create) and no client constraint (global check).
    await this.purchaseInvoiceLinkService.assertPurchaseInvoiceHeaderNotAlreadyLinked(
      payload.purchaseInvoiceHeaderId,
      undefined,
      handlerMeta,
    );

    // Persist and enqueue the extraction job through the single reception service.
    // @rule BR-BPP-SUPPLIER-DOCUMENT-009
    await this.receptionService.main(payload, handlerMeta);
    // #endregion

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
  }
}
