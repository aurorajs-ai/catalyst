/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalGetSupplierDocumentsService } from '@app/business-partner-portal/supplier-document/application/get/business-partner-portal-get-supplier-documents.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetSupplierDocumentsHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetSupplierDocumentsService) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
