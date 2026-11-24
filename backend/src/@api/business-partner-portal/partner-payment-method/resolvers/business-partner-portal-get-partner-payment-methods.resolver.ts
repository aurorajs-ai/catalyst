/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalGetPartnerPaymentMethodsHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalGetPartnerPaymentMethodsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerPaymentMethodsHandler) {}

  @Query('businessPartnerPortalGetPartnerPaymentMethods')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
