/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/payment-method.module.yaml
 */
import { BusinessPartnerPortalPaymentMethod } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePaymentMethodByIdHandler } from '@app/business-partner-portal/payment-method/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentMethod.delete')
export class BusinessPartnerPortalDeletePaymentMethodByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalDeletePaymentMethodByIdHandler) {}

  @Mutation('businessPartnerPortalDeletePaymentMethodById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentMethod> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
