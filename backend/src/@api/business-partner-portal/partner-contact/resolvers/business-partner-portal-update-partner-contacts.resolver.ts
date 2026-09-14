/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import {
  BusinessPartnerPortalPartnerContact,
  BusinessPartnerPortalUpdatePartnerContactsInput,
} from '@api/graphql';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalUpdatePartnerContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePartnerContactsHandler) {}

  @Mutation('businessPartnerPortalUpdatePartnerContacts')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerContactsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerContact[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
