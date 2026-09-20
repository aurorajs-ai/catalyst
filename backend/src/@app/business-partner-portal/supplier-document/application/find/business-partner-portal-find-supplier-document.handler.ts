/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSupplierDocumentHandler {
  constructor(private readonly findService: BusinessPartnerPortalFindSupplierDocumentService) {}

  @Format(BusinessPartnerPortalSupplierDocumentFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!supplierDocument) {
      throw new NotFoundException(`BusinessPartnerPortalSupplierDocument not found`);
    }

    return supplierDocument;
  }
}
