/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
// #region customizations
import { businessPartnerPortalExcludeLinkedSupplierDocuments } from '@app/business-partner-portal/supplier-document/shared/index.js';
// #endregion
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

// #region customizations
/**
 * Back-office listing never returns a LINKED document: the invoice owns it from the link on.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 */
// #endregion
@Injectable()
export class BusinessPartnerPortalGetSupplierDocumentsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetSupplierDocumentsService) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument[]> {
    // #region customizations
    // LINKED documents belong to the purchase invoice: ANDed into the constraint, so a client
    // filter can only narrow it.
    const inboxConstraint = businessPartnerPortalExcludeLinkedSupplierDocuments(constraint);
    // #endregion

    return await this.getService.main(queryStatement, inboxConstraint, handlerMeta);
  }
}
