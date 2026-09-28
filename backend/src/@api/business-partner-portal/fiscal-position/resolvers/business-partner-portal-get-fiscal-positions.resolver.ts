/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPosition } from '@api/graphql.js';
import { BusinessPartnerPortalGetFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.fiscalPosition.get')
export class BusinessPartnerPortalGetFiscalPositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetFiscalPositionsHandler) {}

  @Query('businessPartnerPortalGetFiscalPositions')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalFiscalPosition[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
