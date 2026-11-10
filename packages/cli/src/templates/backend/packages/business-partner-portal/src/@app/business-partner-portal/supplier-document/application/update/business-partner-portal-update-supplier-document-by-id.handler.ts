/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
// #region customizations
import { BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService } from '@app/business-partner-portal/supplier-document/shared/index.js';
// #endregion
import { ApplySchema, EmitEvent, HandlerMeta, Obj, QueryStatement } from '@aurorajs.dev/core-back';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

// #region customizations
/**
 * A LINKED document belongs to the purchase invoice: nothing about it is updated here. The check
 * reads the STORED status, so a payload cannot lift it. Only the extraction links a document, so
 * no payload moves one into LINKED either.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 * @rule BR-BPP-SUPPLIER-DOCUMENT-023
 */
// #endregion
@Injectable()
export class BusinessPartnerPortalUpdateSupplierDocumentByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    // #region customizations
    private readonly purchaseInvoiceLinkService: BusinessPartnerPortalSupplierDocumentPurchaseInvoiceLinkService,
    // #endregion
  ) {}

  @EmitEvent('businessPartnerPortal.supplierDocument.updated')
  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'update' })
  async main(
    payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, not found`,
      );
    }

    // #region customizations
    if (supplierDocument.status === BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, cannot be updated from status: ${supplierDocument.status}`,
      );
    }

    if (payload.status === BusinessPartnerPortalSupplierDocumentStatusEnum.LINKED) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, cannot be updated to status: ${payload.status}`,
      );
    }
    // #endregion

    // #region customizations
    // Enforce the supplier-document ↔ purchase-invoice 1:1 link before persist,
    // turning the DB UNIQUE-index violation into a clean ConflictException.
    // Only re-check when the link actually changes (avoids a redundant SELECT on
    // edits that leave `purchaseInvoiceHeaderId` untouched). Exclude this record
    // (id != payload.id) so re-saving it never false-positives against its own
    // existing link. The check is GLOBAL — the client `constraint` is NOT
    // forwarded (see the guard's docstring).
    if (payload.purchaseInvoiceHeaderId !== supplierDocument.purchaseInvoiceHeaderId) {
      await this.purchaseInvoiceLinkService.assertPurchaseInvoiceHeaderNotAlreadyLinked(
        payload.purchaseInvoiceHeaderId,
        payload.id,
        handlerMeta,
      );
    }
    // #endregion

    // #region customizations
    // @rule BR-BPP-SUPPLIER-DOCUMENT-005: ocrData is the original OCR extraction and is
    // write-once. Reject a second write that differs from what is already persisted;
    // echoing back the identical value is accepted (the admin form resends the whole
    // record, ocrData included, even when the operator never touched it).
    if (
      supplierDocument.ocrData !== null &&
      payload.ocrData !== undefined &&
      'ocrData' in
        Obj.diffAtomic({ ocrData: payload.ocrData }, { ocrData: supplierDocument.ocrData })
    ) {
      throw new ConflictException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, ocrData is write-once and cannot be modified once set`,
      );
    }
    // #endregion

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // cliter/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, supplierDocument);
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
