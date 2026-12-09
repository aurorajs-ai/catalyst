/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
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
 * BR-BPP-SUPPLIER-DOCUMENT-002 — a supplier-document may only recover from
 * REJECTED back to UPLOADED.
 */
const RECOVERABLE_STATUSES: BusinessPartnerPortalSupplierDocumentStatusEnum[] = [
  BusinessPartnerPortalSupplierDocumentStatusEnum.REJECTED,
];
// #endregion

@Injectable()
export class BusinessPartnerPortalRecoverSupplierDocumentHandler {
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

    if (!RECOVERABLE_STATUSES.includes(supplierDocument.status)) {
      throw new BadRequestException(
        `BusinessPartnerPortalSupplierDocument with id: ${payload.id}, cannot be recovered from status: ${supplierDocument.status}`,
      );
    }

    // Atomic: status and rejectionNotes are cleared in the SAME update call.
    // The target status is decided server-side — a client-supplied `status`
    // on the payload is never trusted, and every other field on the payload
    // is dropped (no mass-assignment).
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
        status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
        rejectionNotes: null,
      },
      constraint,
      handlerMeta,
    );

    return true;
    // #endregion
  }
}
