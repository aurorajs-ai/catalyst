/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-payment-method.aurora.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalFindPartnerPaymentMethodResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerPaymentMethodHandler) {}

  @Query('businessPartnerPortalFindPartnerPaymentMethod')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
