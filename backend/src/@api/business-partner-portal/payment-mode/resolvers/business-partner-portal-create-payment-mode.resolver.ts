/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentModeInput,
  BusinessPartnerPortalPaymentMode,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentModeHandler } from '@app/business-partner-portal/payment-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMode.create')
export class BusinessPartnerPortalCreatePaymentModeResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePaymentModeHandler) {}

  @Mutation('businessPartnerPortalCreatePaymentMode')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePaymentModeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
