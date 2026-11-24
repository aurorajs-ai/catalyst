/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartner,
  BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdHandler } from '@app/business-partner-portal/business-partner/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.businessPartner.update')
export class BusinessPartnerPortalUpdateBusinessPartnerByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateBusinessPartnerByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateBusinessPartnerById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateBusinessPartnerByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalBusinessPartner> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
