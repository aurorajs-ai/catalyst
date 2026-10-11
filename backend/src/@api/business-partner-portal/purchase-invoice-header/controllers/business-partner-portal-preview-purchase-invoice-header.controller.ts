/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceHeaderDto } from '@api/business-partner-portal/purchase-invoice-header/index.js';
import { BusinessPartnerPortalPreviewPurchaseInvoiceHeaderHandler } from '@app/business-partner-portal/purchase-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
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
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalPurchaseInvoiceHeaderDto,
  })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
