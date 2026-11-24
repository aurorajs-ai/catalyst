/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/get/business-partner-portal-get-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/application/update/business-partner-portal-update-business-partners-legal-entities.service.js';
import { BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema } from '@app/business-partner-portal/business-partner-legal-entity/domain/index.js';
import { ApplySchema, EmitEvent, HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

@Injectable()
export class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateService: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesService,
    private readonly getService: BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService,
  ) {}

  @EmitEvent('businessPartnerPortal.businessPartnerLegalEntity.updated')
  @ApplySchema({
    schema: BusinessPartnerPortalBusinessPartnerLegalEntityFieldSchema,
    operation: 'update',
  })
  async main(
    payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity[]> {
    await this.updateService.main(payload, queryStatement, constraint, handlerMeta);

    return await this.getService.main(queryStatement, constraint, handlerMeta);
  }
}
