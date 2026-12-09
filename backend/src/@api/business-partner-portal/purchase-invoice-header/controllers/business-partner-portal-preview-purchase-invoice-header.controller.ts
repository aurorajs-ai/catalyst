/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-header.module.yaml
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *  - body is BusinessPartnerPortalPreviewPurchaseInvoiceHeaderDto (the edited invoice) and the
 *    operation returns the derived preview, not a list of invoices.
 *  - the scaffold's `query` and `constraint` body keys are gone: the preview reads one invoice by id.
 */
import {
  BusinessPartnerPortalPreviewPurchaseInvoiceHeaderDto,
  BusinessPartnerPortalPurchaseInvoiceHeaderPreviewDto,
} from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-header')
@Controller('business-partner-portal/purchase-invoice-header/preview')
@Auth('businessPartnerPortal.purchaseInvoiceHeader.get')
export class BusinessPartnerPortalPreviewPurchaseInvoiceHeaderController {
  constructor(private readonly handler: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'preview purchase-invoice-header' })
  @ApiOkResponse({
    description: 'The amounts, warnings and tax id verdicts derived from the edited invoice.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderPreviewDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalPreviewPurchaseInvoiceHeaderDto,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(payload, {
      timezone,
    });
  }
}
