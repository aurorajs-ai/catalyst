/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
// #region customizations
import { businessPartnerPortalExcludeLinkedSupplierDocuments } from '@app/business-partner-portal/supplier-document/shared/index.js';
// #endregion
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

// #region customizations
/**
 * Back-office find never returns a LINKED document (find-by-id stays unfiltered: the invoice review reads its document file through it).
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 */
// #endregion
@Injectable()
export class BusinessPartnerPortalFindSupplierDocumentHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindSupplierDocumentService) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // #region customizations
    // LINKED documents belong to the purchase invoice: ANDed into the constraint, so a client
    // filter can only narrow it.
    const inboxConstraint = businessPartnerPortalExcludeLinkedSupplierDocuments(constraint);
    // #endregion

    const supplierDocument = await this.findService.main(
      queryStatement,
      inboxConstraint,
      handlerMeta,
    );

    if (!supplierDocument) {
      throw new NotFoundException(`BusinessPartnerPortalSupplierDocument not found`);
    }

    return supplierDocument;
  }
}
