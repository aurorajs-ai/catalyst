/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartnerLegalEntity.get')
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Query('businessPartnerPortalFindBusinessPartnerLegalEntityById')
  async main(
    @Args('businessPartnerId') businessPartnerId: string,
    @Args('legalEntityId') legalEntityId: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalBusinessPartnerLegalEntity> {
    return await this.handler.main(businessPartnerId, legalEntityId, constraint, {
      timezone,
    });
  }
}
