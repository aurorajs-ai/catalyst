/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
  BusinessPartnerPortalPurchaseInvoicePosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionHandler } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoicePosition.create')
export class BusinessPartnerPortalCreatePurchaseInvoicePositionResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePurchaseInvoicePositionHandler,
  ) {}

  @Mutation('businessPartnerPortalCreatePurchaseInvoicePosition')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreatePurchaseInvoicePositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalPurchaseInvoicePosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
