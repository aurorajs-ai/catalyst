/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSupplierDocumentRepository } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindSupplierDocumentService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  ) {}

  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    const supplierDocument = await this.repository.find({
      queryStatement,
      constraint,
      handlerMeta,
    });

    return supplierDocument;
  }
}
