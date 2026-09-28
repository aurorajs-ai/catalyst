/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateTaxesHandler } from '@app/business-partner-portal/tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tax.get')
export class BusinessPartnerPortalPaginateTaxesResolver {
  constructor(private readonly handler: BusinessPartnerPortalPaginateTaxesHandler) {}

  @Query('businessPartnerPortalPaginateTaxes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
