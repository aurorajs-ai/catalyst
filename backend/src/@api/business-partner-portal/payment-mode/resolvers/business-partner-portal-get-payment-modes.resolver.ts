/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql';
import { BusinessPartnerPortalGetPaymentModesHandler } from '@app/business-partner-portal/payment-mode';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMode.get')
export class BusinessPartnerPortalGetPaymentModesResolver {
  constructor(private readonly handler: BusinessPartnerPortalGetPaymentModesHandler) {}

  @Query('businessPartnerPortalGetPaymentModes')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPaymentMode[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
