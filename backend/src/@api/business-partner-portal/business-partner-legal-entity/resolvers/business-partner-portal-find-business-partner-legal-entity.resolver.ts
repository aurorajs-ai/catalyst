/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.get')
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindBusinessPartnerLegalEntityHandler,
  ) {}

  @Query('businessPartnerPortalFindBusinessPartnerLegalEntity')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
