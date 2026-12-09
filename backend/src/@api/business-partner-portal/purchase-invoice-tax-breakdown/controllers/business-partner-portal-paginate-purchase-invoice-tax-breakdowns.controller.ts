/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-tax-breakdown.module.yaml
 */
import { BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Pagination, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdowns/paginate')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.get')
export class BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsController {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginatePurchaseInvoiceTaxBreakdownsHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate purchase-invoice-tax-breakdowns' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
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
