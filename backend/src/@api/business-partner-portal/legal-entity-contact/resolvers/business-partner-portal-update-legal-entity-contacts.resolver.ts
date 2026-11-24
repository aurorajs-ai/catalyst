/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalUpdateLegalEntityContactsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.update')
export class BusinessPartnerPortalUpdateLegalEntityContactsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityContactsHandler) {}

  @Mutation('businessPartnerPortalUpdateLegalEntityContacts')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateLegalEntityContactsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
