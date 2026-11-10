/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalCreateSupplierDocumentInput } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleSupplierDocumentRepository } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalCreateSupplierDocumentService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateSupplierDocumentInput,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
