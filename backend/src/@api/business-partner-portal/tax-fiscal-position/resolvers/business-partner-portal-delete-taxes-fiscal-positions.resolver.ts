/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxFiscalPosition.delete')
export class BusinessPartnerPortalDeleteTaxesFiscalPositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalDeleteTaxesFiscalPositionsHandler) {}

  @Mutation('businessPartnerPortalDeleteTaxesFiscalPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
