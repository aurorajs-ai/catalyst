/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTraceDto } from '@api/business-partner-portal/purchase-invoice-trace/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTraceHandler } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-trace')
@Controller('business-partner-portal/purchase-invoice-trace/find')
@Auth('businessPartnerPortal.purchaseInvoiceTrace.get')
export class BusinessPartnerPortalFindPurchaseInvoiceTraceController {
  constructor(private readonly handler: BusinessPartnerPortalFindPurchaseInvoiceTraceHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-trace according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPurchaseInvoiceTraceDto,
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
