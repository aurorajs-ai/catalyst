/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdService {
  constructor(
    private readonly repository: BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository,
  ) {}

  async main(
    businessPartnerId: string,
    legalEntityId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<void> {
    const businessPartnerLegalEntity = await this.repository.findById(undefined, {
      constraint,
      handlerMeta,
      findArguments: {
        businessPartnerId: businessPartnerId,
        legalEntityId: legalEntityId,
      },
    });

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        businessPartnerId: businessPartnerLegalEntity.businessPartnerId,
        legalEntityId: businessPartnerLegalEntity.legalEntityId,
      },
    });
  }
}
