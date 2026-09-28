/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-group.aurora.yaml
 */
import { BusinessPartnerPortalTaxGroup } from '@api/graphql.js';
import { BusinessPartnerPortalFindTaxGroupByIdHandler } from '@app/business-partner-portal/tax-group/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxGroup.get')
export class BusinessPartnerPortalFindTaxGroupByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindTaxGroupByIdHandler) {}

  @Query('businessPartnerPortalFindTaxGroupById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalTaxGroup> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
