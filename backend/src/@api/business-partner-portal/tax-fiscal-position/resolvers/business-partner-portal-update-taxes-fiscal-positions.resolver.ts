/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxFiscalPosition.update')
export class BusinessPartnerPortalUpdateTaxesFiscalPositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxesFiscalPositionsHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxesFiscalPositions')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxesFiscalPositionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
