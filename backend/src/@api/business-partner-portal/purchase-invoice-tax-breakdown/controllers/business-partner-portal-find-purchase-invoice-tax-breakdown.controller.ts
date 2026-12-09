/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdown/find')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.get')
export class BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPurchaseInvoiceTaxBreakdownHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-tax-breakdown according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
