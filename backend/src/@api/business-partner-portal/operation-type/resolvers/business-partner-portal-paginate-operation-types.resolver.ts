/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateOperationTypesHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.operationType.get')
export class BusinessPartnerPortalPaginateOperationTypesResolver {
  constructor(private readonly handler: BusinessPartnerPortalPaginateOperationTypesHandler) {}

  @Query('businessPartnerPortalPaginateOperationTypes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
