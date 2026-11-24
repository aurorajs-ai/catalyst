/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-payment-method.module.yaml
 */
import { BusinessPartnerPortalPartnerPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePartnerPaymentMethodByIdHandler } from '@app/business-partner-portal/partner-payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.partnerPaymentMethod.delete')
export class BusinessPartnerPortalDeletePartnerPaymentMethodByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePartnerPaymentMethodByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalDeletePartnerPaymentMethodById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPartnerPaymentMethod> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
