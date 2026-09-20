/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentCollectionModeInput,
  BusinessPartnerPortalPaymentCollectionMode,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentCollectionModeHandler } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentCollectionMode.create')
export class BusinessPartnerPortalCreatePaymentCollectionModeResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePaymentCollectionModeHandler) {}

  @Mutation('businessPartnerPortalCreatePaymentCollectionMode')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePaymentCollectionModeInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
