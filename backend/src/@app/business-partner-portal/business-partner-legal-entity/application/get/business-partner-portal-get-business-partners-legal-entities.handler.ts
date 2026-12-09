/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetBusinessPartnersLegalEntitiesHandler {
  constructor(
    private readonly getService: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
  ) {}

  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
