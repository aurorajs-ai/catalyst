/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax, BusinessPartnerPortalUpdateTaxByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxByIdHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tax.update')
export class BusinessPartnerPortalUpdateTaxByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTax> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
