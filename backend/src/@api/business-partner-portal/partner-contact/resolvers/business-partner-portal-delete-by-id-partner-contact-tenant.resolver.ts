/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
import { BusinessPartnerPortalUpdatePartnerContactByIdInput } from '@api/graphql';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler } from '@app/business-partner-portal/partner-contact';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerContact.update')
export class BusinessPartnerPortalDeleteByIdPartnerContactTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalDeleteByIdPartnerContactTenant')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerContactByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
