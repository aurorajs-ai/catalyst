/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/legal-entity.aurora.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalLegalEntityFieldSchema } from '@app/business-partner-portal/legal-entity/domain/index.js';
import { Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalGetLegalEntitiesHandler {
  constructor(private readonly getService: BusinessPartnerPortalGetLegalEntitiesService) {}

  @Format(BusinessPartnerPortalLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalLegalEntity[]> {
    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
