/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxGroupInput,
  BusinessPartnerPortalTaxGroup,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxGroupHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxGroup.create')
export class BusinessPartnerPortalCreateTaxGroupResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxGroupHandler) {}

  @Mutation('businessPartnerPortalCreateTaxGroup')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateTaxGroupInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
