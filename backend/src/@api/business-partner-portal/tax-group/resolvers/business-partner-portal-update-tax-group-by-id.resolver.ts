/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxGroup,
  BusinessPartnerPortalUpdateTaxGroupByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxGroupByIdHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxGroup.update')
export class BusinessPartnerPortalUpdateTaxGroupByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxGroupByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxGroupById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxGroupByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
