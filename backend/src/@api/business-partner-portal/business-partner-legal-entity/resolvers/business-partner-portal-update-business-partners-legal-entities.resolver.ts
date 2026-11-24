/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntity,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.update')
export class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdateBusinessPartnersLegalEntities')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
