/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import {
  BusinessPartnerPortalCreateLegalEntityContactInput,
  BusinessPartnerPortalLegalEntityContact,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateLegalEntityContactHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.legalEntityContact.create')
export class BusinessPartnerPortalCreateLegalEntityContactResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateLegalEntityContactHandler) {}

  @Mutation('businessPartnerPortalCreateLegalEntityContact')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateLegalEntityContactInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalLegalEntityContact> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
