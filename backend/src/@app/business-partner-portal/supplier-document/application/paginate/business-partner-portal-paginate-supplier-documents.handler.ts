/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-documents.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
// #region customizations
import { businessPartnerPortalExcludeLinkedSupplierDocuments } from '@app/business-partner-portal/supplier-document/shared/index.js';
// #endregion
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

// #region customizations
/**
 * Back-office pagination never returns a LINKED document: the invoice owns it from the link on.
 *
 * @rule BR-BPP-SUPPLIER-DOCUMENT-017
 */
// #endregion
@Injectable()
export class BusinessPartnerPortalPaginateSupplierDocumentsHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateSupplierDocumentsService,
  ) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // #region customizations
    // LINKED documents belong to the purchase invoice: ANDed into the constraint, so a client
    // filter can only narrow it (it also drives the paginate total).
    const inboxConstraint = businessPartnerPortalExcludeLinkedSupplierDocuments(constraint);
    // #endregion

    return await this.paginateService.main(queryStatement, inboxConstraint, handlerMeta);
  }
}
