/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position-tax.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTaxDto } from '@api/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-position-tax')
@Controller('business-partner-portal/purchase-invoice-position-tax/find')
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.get')
export class BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-position-tax by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
