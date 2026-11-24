/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalDrizzleSupplierDocumentRepository } from '@app/business-partner-portal/supplier-document/infrastructure/drizzle/business-partner-portal-drizzle-supplier-document.repository.js';
import { HandlerMeta } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { BusinessPartnerPortalCreateSupplierDocumentPayload } from '../business-partner-portal-supplier-document.payload-types.js';

@Injectable()
export class BusinessPartnerPortalCreateSupplierDocumentService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleSupplierDocumentRepository,
  ) {}

  async main(
    payload: BusinessPartnerPortalCreateSupplierDocumentPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    await this.repository.create(payload, {
      createOptions: handlerMeta?.repositoryOptions,
    });
  }
}
