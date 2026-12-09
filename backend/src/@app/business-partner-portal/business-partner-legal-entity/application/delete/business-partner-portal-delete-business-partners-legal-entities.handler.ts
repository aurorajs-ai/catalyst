/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/delete/business-partner-portal-delete-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { EmitEvent, Format, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteService: BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesService,
    private readonly getService: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.deleted')
  @Format(BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity[]> {
    const businessPartnersLegalEntities = await this.getService.main(
      queryStatement,
      constraint,
      handlerMeta,
    );

    await this.deleteService.main(queryStatement, constraint, handlerMeta);

    return businessPartnersLegalEntities;
  }
}
