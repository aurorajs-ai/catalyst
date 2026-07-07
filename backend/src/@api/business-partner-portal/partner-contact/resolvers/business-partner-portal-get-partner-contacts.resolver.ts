/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalPartnerContact } from '@api/graphql';
import { BusinessPartnerPortalGetPartnerContactsHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.get')
export class BusinessPartnerPortalGetPartnerContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerContactsHandler) {}

  @Query('businessPartnerPortalGetPartnerContacts')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
