/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateTaxFiscalPositionInput,
  BusinessPartnerPortalTaxFiscalPosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateTaxFiscalPositionHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxFiscalPosition.create')
export class BusinessPartnerPortalCreateTaxFiscalPositionResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateTaxFiscalPositionHandler) {}

  @Mutation('businessPartnerPortalCreateTaxFiscalPosition')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateTaxFiscalPositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
