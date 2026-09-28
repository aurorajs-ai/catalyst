/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalFiscalPosition,
  BusinessPartnerPortalUpdateFiscalPositionsInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.fiscalPosition.update')
export class BusinessPartnerPortalUpdateFiscalPositionsResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateFiscalPositionsHandler) {}

  @Mutation('businessPartnerPortalUpdateFiscalPositions')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateFiscalPositionsInput,
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition[]> {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
