/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-header.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoiceHeaderDto } from '@api/business-partner-portal/sales-invoice-header/index.js';
import { BusinessPartnerPortalGetSalesInvoiceHeadersHandler } from '@app/business-partner-portal/sales-invoice-header/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] sales-invoice-header')
@Controller('business-partner-portal/sales-invoice-headers/get')
@Auth('businessPartnerPortal.salesInvoiceHeader.get')
export class BusinessPartnerPortalGetSalesInvoiceHeadersController {
  constructor(private readonly handler: BusinessPartnerPortalGetSalesInvoiceHeadersHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get sales-invoice-headers according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalSalesInvoiceHeaderDto],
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
