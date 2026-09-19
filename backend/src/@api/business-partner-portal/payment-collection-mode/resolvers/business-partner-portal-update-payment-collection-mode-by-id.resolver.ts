/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/payment-collection-mode.aurora.yaml
 */
import {
  BusinessPartnerPortalPaymentCollectionMode,
  BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
} from '@api/graphql.js';
import { BusinessPartnerPortalUpdatePaymentCollectionModeByIdHandler } from '@app/business-partner-portal/payment-collection-mode/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.paymentCollectionMode.update')
export class BusinessPartnerPortalUpdatePaymentCollectionModeByIdResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePaymentCollectionModeByIdHandler,
  ) {}

  @Mutation('businessPartnerPortalUpdatePaymentCollectionModeById')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdatePaymentCollectionModeByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPaymentCollectionMode> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
