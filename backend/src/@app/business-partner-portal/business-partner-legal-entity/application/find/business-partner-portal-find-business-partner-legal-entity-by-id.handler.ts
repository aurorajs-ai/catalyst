/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService } from '@app/business-partner-portal/business-partner-legal-entity/application/find/business-partner-portal-find-business-partner-legal-entity-by-id.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdHandler {
  constructor(
    private readonly findByIdService: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdService,
  ) {}

  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    businessPartnerId: string,
    legalEntityId: string,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    const businessPartnerLegalEntity = await this.findByIdService.main(
      businessPartnerId,
      legalEntityId,
      constraint,
      handlerMeta,
    );

    if (!businessPartnerLegalEntity) {
      throw new NotFoundException(
        `BusinessPartnerPortalBusinessPartnerLegalEntity with businessPartnerId: ${businessPartnerId}, legalEntityId: ${legalEntityId}, not found`,
      );
    }

    return businessPartnerLegalEntity;
  }
}
