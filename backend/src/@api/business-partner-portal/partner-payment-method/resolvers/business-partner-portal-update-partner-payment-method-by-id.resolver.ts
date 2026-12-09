/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import {
  BusinessPartnerPortalPartnerPaymentMethod,
  BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.update')
export class BusinessPartnerPortalUpdatePartnerPaymentMethodByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePartnerPaymentMethodById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePartnerPaymentMethodByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
