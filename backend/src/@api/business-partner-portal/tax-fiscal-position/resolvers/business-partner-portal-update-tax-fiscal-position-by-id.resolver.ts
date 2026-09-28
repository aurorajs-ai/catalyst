/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import {
  BusinessPartnerPortalTaxFiscalPosition,
  BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.taxFiscalPosition.update')
export class BusinessPartnerPortalUpdateTaxFiscalPositionByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdateTaxFiscalPositionByIdHandler) {}

  @Mutation('businessPartnerPortalUpdateTaxFiscalPositionById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateTaxFiscalPositionByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalTaxFiscalPosition> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
