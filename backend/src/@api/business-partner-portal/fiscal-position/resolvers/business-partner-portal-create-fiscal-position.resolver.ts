/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateFiscalPositionInput,
  BusinessPartnerPortalFiscalPosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateFiscalPositionHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.fiscalPosition.create')
export class BusinessPartnerPortalCreateFiscalPositionResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateFiscalPositionHandler) {}

  @Mutation('businessPartnerPortalCreateFiscalPosition')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateFiscalPositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalFiscalPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
