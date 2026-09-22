/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/operation-type.aurora.yaml
 */
import { BusinessPartnerPortalOperationType } from '@api/graphql.js';
import { BusinessPartnerPortalFindOperationTypeHandler } from '@app/business-partner-portal/operation-type/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.operationType.get')
export class BusinessPartnerPortalFindOperationTypeResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindOperationTypeHandler) {}

  @Query('businessPartnerPortalFindOperationType')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalOperationType> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
