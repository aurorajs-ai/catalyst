/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalPaymentMode,
  BusinessPartnerPortalUpdatePaymentModeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePaymentModeByIdHandler } from '@app/business-partner-portal/payment-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMode.update')
export class BusinessPartnerPortalUpdatePaymentModeByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePaymentModeByIdHandler) {}

  @Mutation('businessPartnerPortalUpdatePaymentModeById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePaymentModeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
