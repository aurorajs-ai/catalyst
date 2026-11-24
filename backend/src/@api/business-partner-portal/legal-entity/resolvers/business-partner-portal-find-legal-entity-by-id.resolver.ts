/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntity } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityByIdHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntity.get')
export class BusinessPartnerPortalFindLegalEntityByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindLegalEntityByIdHandler) {}

  @Query('businessPartnerPortalFindLegalEntityById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<BusinessPartnerPortalLegalEntity> {
    return await this.handler.main(id, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
