/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput } from '@api/graphql.js';
import { BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.create')
export class BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreateBusinessPartnersLegalEntitiesHandler,
  ) {}

  @Mutation('businessPartnerPortalCreateBusinessPartnersLegalEntities')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput[],
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
