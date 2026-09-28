/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalFiscalPosition,
  BusinessPartnerPortalUpdateFiscalPositionByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateFiscalPositionByIdHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.fiscalPosition.update')
export class BusinessPartnerPortalUpdateFiscalPositionByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateFiscalPositionByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateFiscalPositionById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateFiscalPositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
