/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePositionDto } from '@api/business-partner-portal/sales-invoice-position/index.js';
import { BusinessPartnerPortalGetSalesInvoicePositionsHandler } from '@app/business-partner-portal/sales-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] sales-invoice-position')
@Controller('business-partner-portal/sales-invoice-positions/get')
@Auth('businessPartnerPortal.salesInvoicePosition.get')
export class BusinessPartnerPortalGetSalesInvoicePositionsController {
  constructor(private readonly handler: BusinessPartnerPortalGetSalesInvoicePositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sales-invoice-positions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalSalesInvoicePositionDto],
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
