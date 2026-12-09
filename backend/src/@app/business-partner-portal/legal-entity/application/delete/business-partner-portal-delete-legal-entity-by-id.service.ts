/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalDrizzleLegalEntityRepository } from '@app/business-partner-portal/legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-legal-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteLegalEntityByIdService {
  constructor(private readonly repository: BusinessPartnerPortalDrizzleLegalEntityRepository) {}

  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<void> {
    const legalEntity = await this.repository.findById(id, {
      constraint,
      handlerMeta,
    });

    await this.repository.deleteById(legalEntity.id, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
    });
  }
}
