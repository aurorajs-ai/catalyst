/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalCreatePartnerPaymentMethodInput,
  BusinessPartnerPortalPartnerPaymentMethod,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePartnerPaymentMethodHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.create')
export class BusinessPartnerPortalCreatePartnerPaymentMethodResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreatePartnerPaymentMethodHandler) {}

  @Mutation('businessPartnerPortalCreatePartnerPaymentMethod')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePartnerPaymentMethodInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
