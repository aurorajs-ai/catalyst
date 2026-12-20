/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalDrizzleBusinessPartnerLegalEntityRepository } from '@app/business-partner-portal/business-partner-legal-entity/infrastructure/drizzle/business-partner-portal-drizzle-business-partner-legal-entity.repository.js';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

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

    // The read enforces the caller's scope. The delete targets the REQUESTED key: the row read is
    // never trusted, because a client aggregation in the constraint can shape its values.
    if (!businessPartnerLegalEntity)
      throw new NotFoundException('BusinessPartnerPortalBusinessPartnerLegalEntity not found');

    await this.repository.deleteById(undefined, {
      deleteOptions: handlerMeta?.repositoryOptions,
      handlerMeta,
      findArguments: {
        businessPartnerId: businessPartnerId,
        legalEntityId: legalEntityId,
      },
    });
  }
}
