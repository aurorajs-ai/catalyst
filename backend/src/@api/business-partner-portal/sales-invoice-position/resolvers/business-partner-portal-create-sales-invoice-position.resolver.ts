/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoicePositionInput,
  BusinessPartnerPortalSalesInvoicePosition,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSalesInvoicePositionHandler } from '@app/business-partner-portal/sales-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.salesInvoicePosition.create')
export class BusinessPartnerPortalCreateSalesInvoicePositionResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateSalesInvoicePositionHandler) {}

  @Mutation('businessPartnerPortalCreateSalesInvoicePosition')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateSalesInvoicePositionInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalSalesInvoicePosition> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
