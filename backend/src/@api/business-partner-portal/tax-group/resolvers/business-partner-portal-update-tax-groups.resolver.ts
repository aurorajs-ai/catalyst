/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxGroup,
  BusinessPartnerPortalUpdateTaxGroupsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxGroupsHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxGroup.update')
export class BusinessPartnerPortalUpdateTaxGroupsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxGroupsHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxGroups')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxGroupsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxGroup[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
