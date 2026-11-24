/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPaymentMethod,
  BusinessPartnerPortalUpdatePaymentMethodByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePaymentMethodByIdHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMethod.update')
export class BusinessPartnerPortalUpdatePaymentMethodByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalUpdatePaymentMethodByIdHandler) {}

  @Mutation('businessPartnerPortalUpdatePaymentMethodById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePaymentMethodByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
