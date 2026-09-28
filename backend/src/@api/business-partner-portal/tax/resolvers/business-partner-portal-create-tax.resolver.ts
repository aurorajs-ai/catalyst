/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalCreateTaxInput, BusinessPartnerPortalTax } from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tax.create')
export class BusinessPartnerPortalCreateTaxResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxHandler) {}

  @Mutation('businessPartnerPortalCreateTax')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateTaxInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTax> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
