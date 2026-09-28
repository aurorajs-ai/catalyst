/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { BusinessPartnerPortalTax, BusinessPartnerPortalUpdateTaxesInput } from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxesHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tax.update')
export class BusinessPartnerPortalUpdateTaxesResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxesHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxes')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxesInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTax[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
