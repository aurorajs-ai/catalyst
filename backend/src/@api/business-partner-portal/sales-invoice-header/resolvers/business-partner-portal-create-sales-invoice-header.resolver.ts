/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
  BusinessPartnerPortalSalesInvoiceHeader,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSalesInvoiceHeaderHandler } from '@app/business-partner-portal/sales-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.salesInvoiceHeader.create')
export class BusinessPartnerPortalCreateSalesInvoiceHeaderResolver {
  constructor(private readonly handler: BusinessPartnerPortalCreateSalesInvoiceHeaderHandler) {}

  @Mutation('businessPartnerPortalCreateSalesInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalCreateSalesInvoiceHeaderInput,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<BusinessPartnerPortalSalesInvoiceHeader> {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
