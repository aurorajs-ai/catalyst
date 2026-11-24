/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityContact,
  BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.update')
export class BusinessPartnerPortalUpdateLegalEntityContactByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityContactByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateLegalEntityContactById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateLegalEntityContactByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
