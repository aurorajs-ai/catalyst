/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxFiscalPosition.get')
export class BusinessPartnerPortalGetTaxesFiscalPositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetTaxesFiscalPositionsHandler) {}

  @Query('businessPartnerPortalGetTaxesFiscalPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
