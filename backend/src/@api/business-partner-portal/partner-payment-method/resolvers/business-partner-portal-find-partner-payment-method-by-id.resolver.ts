/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalFindPartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.get')
export class BusinessPartnerPortalFindPartnerPaymentMethodByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerPaymentMethodByIdHandler) {}

  @Query('businessPartnerPortalFindPartnerPaymentMethodById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
