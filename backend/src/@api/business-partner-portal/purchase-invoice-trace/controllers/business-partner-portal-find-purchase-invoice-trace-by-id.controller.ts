/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-trace.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTraceDto } from '@api/business-partner-portal/purchase-invoice-trace/index.js';
import { BusinessPartnerPortalFindPurchaseInvoiceTraceByIdHandler } from '@app/business-partner-portal/purchase-invoice-trace/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-trace')
@Controller('business-partner-portal/purchase-invoice-trace/find')
@Auth('businessPartnerPortal.purchaseInvoiceTrace.get')
export class BusinessPartnerPortalFindPurchaseInvoiceTraceByIdController {
  constructor(private readonly handler: BusinessPartnerPortalFindPurchaseInvoiceTraceByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-trace by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPurchaseInvoiceTraceDto,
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
