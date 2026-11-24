/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - payload is BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput (the edited invoice) and the
 *    query returns the derived preview, not a list of invoices.
 *  - the scaffold's `query` and `constraint` arguments are gone: the preview reads one invoice by id.
 */
import {
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
  BusinessPartnerPortalPurchaseInvoiceHeaderPreview,
} from '@api/graphql.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.purchaseInvoiceHeader.get')
export class BusinessPartnerPortalPreviewPurchaseInvoiceHeaderResolver {
  constructor(private readonly handler: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler) {}

  @Query('businessPartnerPortalPreviewPurchaseInvoiceHeader')
  async main(
    @Args('payload') payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderInput,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalPurchaseInvoiceHeaderPreview> {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
