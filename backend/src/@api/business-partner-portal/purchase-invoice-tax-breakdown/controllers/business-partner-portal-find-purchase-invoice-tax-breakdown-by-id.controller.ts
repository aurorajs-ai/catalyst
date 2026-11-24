/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdown/find')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.get')
export class BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-tax-breakdown by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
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
