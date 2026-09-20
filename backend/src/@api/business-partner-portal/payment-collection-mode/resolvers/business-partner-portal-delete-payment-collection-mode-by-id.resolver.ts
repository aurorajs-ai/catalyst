/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import { BusinessPartnerPortalPaymentCollectionMode } from '@api/graphql.js';
import { BusinessPartnerPortalDeletePaymentCollectionModeByIdHandler } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentCollectionMode.delete')
export class BusinessPartnerPortalDeletePaymentCollectionModeByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePaymentCollectionModeByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalDeletePaymentCollectionModeById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
