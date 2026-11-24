/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocument, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import {
  businessPartnerPortalAssertTenantReadStatement,
  businessPartnerPortalOmitNotesFromSupplierDocument,
  businessPartnerPortalSignSupplierDocumentFileUrl,
  SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    // #region customizations
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
    // #endregion
  ) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    account: IamAccount,
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // #region customizations
    businessPartnerPortalAssertTenantReadStatement(constraint);
    // #endregion

    const supplierDocument = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${id}, not found`,
      );
    }

    // #region customizations
    // Signs the persisted UNSIGNED `file.url` per-read (BR-BPP-SUPPLIER-DOCUMENT-022). A signing
    // error propagates (fail-closed): the caller never receives the raw unsigned reference.
    // Internal notes never reach a supplier account (YAML: `notes` "Not visible to supplier").
    return businessPartnerPortalOmitNotesFromSupplierDocument(
      businessPartnerPortalSignSupplierDocumentFileUrl(
        supplierDocument,
        this.signedUrl,
        SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
      ),
    );
    // #endregion
  }
}
