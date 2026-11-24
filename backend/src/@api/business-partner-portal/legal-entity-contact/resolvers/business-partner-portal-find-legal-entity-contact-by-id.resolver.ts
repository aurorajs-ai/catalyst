/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.get')
export class BusinessPartnerPortalFindLegalEntityContactByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindLegalEntityContactByIdHandler) {}

  @Query('businessPartnerPortalFindLegalEntityContactById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
