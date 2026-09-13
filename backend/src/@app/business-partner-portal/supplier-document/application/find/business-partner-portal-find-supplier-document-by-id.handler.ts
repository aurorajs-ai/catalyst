/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain';
import {
  businessPartnerPortalSignSupplierDocumentFileUrl,
  SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
} from '@app/business-partner-portal/supplier-document/shared';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSupplierDocumentByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
    // #region customizations
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
    // #endregion
  ) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    id: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(
        `BusinessPartnerPortalSupplierDocument with id: ${id}, not found`,
      );
    }

    // #region customizations
    // The persisted `file.url` is UNSIGNED (D2) — sign it per-read via the
    // shared helper before returning, so the raw private reference never
    // leaks. A signing error propagates (fail-closed): the caller never
    // receives the document with a raw/unsigned url.
    return businessPartnerPortalSignSupplierDocumentFileUrl(
      supplierDocument,
      this.signedUrl,
      SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
    );
    // #endregion
  }
}
