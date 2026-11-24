/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContact } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.delete')
export class BusinessPartnerPortalDeleteLegalEntityContactByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalDeleteLegalEntityContactByIdHandler) {}

  @Mutation('businessPartnerPortalDeleteLegalEntityContactById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
