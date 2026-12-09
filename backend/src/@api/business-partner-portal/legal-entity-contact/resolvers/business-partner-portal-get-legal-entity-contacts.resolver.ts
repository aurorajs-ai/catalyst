/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalGetLegalEntityContactsHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.get')
export class BusinessPartnerPortalGetLegalEntityContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetLegalEntityContactsHandler) {}

  @Query('businessPartnerPortalGetLegalEntityContacts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalLegalEntityContact[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
