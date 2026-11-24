/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { IamAccount, Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/paginate/business-partner-portal-paginate-supplier-documents.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import {
  businessPartnerPortalAssertTenantReadStatement,
  businessPartnerPortalOmitNotesFromSupplierDocument,
} from '@app/business-partner-portal/supplier-document/shared/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalPaginateSupplierDocumentTenantHandler {
  constructor(
    private readonly paginateService: BusinessPartnerPortalPaginateSupplierDocumentsService,
  ) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    account: IamAccount,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<Pagination> {
    // #region customizations
    businessPartnerPortalAssertTenantReadStatement(queryStatement, constraint);
    // #endregion

    const pagination = await this.paginateService.main(queryStatement, constraint, handlerMeta);

    // #region customizations
    // Internal notes never reach a supplier account (YAML: `notes` "Not visible to supplier").
    return {
      ...pagination,
      rows: pagination.rows.map(businessPartnerPortalOmitNotesFromSupplierDocument),
    };
    // #endregion
  }
}
