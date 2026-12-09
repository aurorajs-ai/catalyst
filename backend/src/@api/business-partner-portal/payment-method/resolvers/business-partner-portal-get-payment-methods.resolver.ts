/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalGetPaymentMethodsHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMethod.get')
export class BusinessPartnerPortalGetPaymentMethodsResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPaymentMethodsHandler) {}

  @Query('businessPartnerPortalGetPaymentMethods')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPaymentMethod[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
