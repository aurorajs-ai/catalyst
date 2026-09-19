/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentMode } from '@api/graphql.js';
import { BusinessPartnerPortalFindPaymentModeByIdHandler } from '@app/business-partner-portal/payment-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMode.get')
export class BusinessPartnerPortalFindPaymentModeByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindPaymentModeByIdHandler) {}

  @Query('businessPartnerPortalFindPaymentModeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPaymentMode> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
