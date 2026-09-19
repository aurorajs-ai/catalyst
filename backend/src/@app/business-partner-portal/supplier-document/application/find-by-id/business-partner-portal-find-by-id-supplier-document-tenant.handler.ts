/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import {
  businessPartnerPortalSignSupplierDocumentFileUrl,
  SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import {
  IStorageAccountSignedUrl,
  STORAGE_ACCOUNT_SIGNED_URL,
} from '@bridges/storage-account/signed-url/index.js';
import { Inject, Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler {
  constructor(
    // #region customizations
    @Inject(STORAGE_ACCOUNT_SIGNED_URL)
    private readonly signedUrl: IStorageAccountSignedUrl,
    // #endregion
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument[]> {
    // TODO: implement business logic
    const supplierDocuments: BusinessPartnerPortalSupplierDocument[] = [];

    // #region customizations
    // Signs every returned document's persisted UNSIGNED `file.url` per-read
    // (BR-BPP-SUPPLIER-DOCUMENT). Inert today (the array above is always
    // empty until the query logic is implemented) but activates
    // automatically once it is.
    return supplierDocuments.map((supplierDocument) =>
      businessPartnerPortalSignSupplierDocumentFileUrl(
        supplierDocument,
        this.signedUrl,
        SUPPLIER_DOCUMENT_SIGNED_URL_EXPIRATION_MS,
      ),
    );
    // #endregion
  }
}
