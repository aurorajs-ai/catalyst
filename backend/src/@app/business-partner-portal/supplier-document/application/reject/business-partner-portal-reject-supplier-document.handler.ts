/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from '@api/business-partner-portal/supplier-document/index.js';
import {
  BusinessPartnerPortalSupplierDocumentStatusEnum,
  BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/update/business-partner-portal-update-supplier-document-by-id.service.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

// #region customizations
/**
 * BR-BPP-SUPPLIER-DOCUMENT-003 — a supplier-document may transition to
 * REJECTED from any of these statuses. LINKED and PENDING_UPLOAD (and an
 * already-REJECTED document) are NOT rejectable. A reject also REQUIRES a
 * non-empty `rejectionNotes` — a document cannot be rejected without a
 * reason.
 */
const REJECTABLE_STATUSES: BusinessPartnerPortalSupplierDocumentStatusEnum[] = [
  BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.VALIDATED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.SENT_FOR_PROCESSING,
  BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSING,
  BusinessPartnerPortalSupplierDocumentStatusEnum.PROCESSED,
  BusinessPartnerPortalSupplierDocumentStatusEnum.ERROR,
];
// #endregion

@Injectable()
export class BusinessPartnerPortalRejectSupplierDocumentHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    private readonly updateByIdService: BusinessPartnerPortalUpdateSupplierDocumentByIdService,
  ) {}

  async main(
    payload:
      | BusinessPartnerPortalUpdateSupplierDocumentByIdInput
      | BusinessPartnerPortalUpdateSupplierDocumentByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // #region customizations
    const supplierDocument = await this.findByIdService.main(payload.id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, not found`,
      );
    }

    if (!REJECTABLE_STATUSES.includes(supplierDocument.status)) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, cannot be rejected from status: ${supplierDocument.status}`,
      );
    }

    if (!payload.rejectionNotes || !payload.rejectionNotes.trim()) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, requires rejectionNotes to be rejected`,
      );
    }

    // The target status is decided server-side; only `rejectionNotes` comes
    // from the client payload — a client-supplied `status` is never trusted,
    // and every other field on the payload is dropped (no mass-assignment).
    //
    // This transition calls the update SERVICE directly, not the update
    // HANDLER, so it intentionally does NOT emit
    // `businessPartnerPortal.supplierDocument.updated` and does NOT run
    // `@ApplySchema`. This mirrors the provisioning-service precedent; no
    // domain-event consumer exists today for this transition (revisit if a
    // projector/saga needs it).
    await this.updateByIdService.main(
      {
        id: payload.id,
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
        rejectionNotes: payload.rejectionNotes.trim(),
      },
      constraint,
      handlerMeta,
    );

    return true;
    // #endregion
  }
}
