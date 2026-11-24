/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePaymentMethodInput,
  BusinessPartnerPortalPaymentMethod,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePaymentMethodHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMethod.create')
export class BusinessPartnerPortalCreatePaymentMethodResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePaymentMethodHandler) {}

  @Mutation('businessPartnerPortalCreatePaymentMethod')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePaymentMethodInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
