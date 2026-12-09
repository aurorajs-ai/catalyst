/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/purchase-invoice-position.module.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionDto } from '@api/business-partner-portal/purchase-invoice-position/index.js';
import { BusinessPartnerPortalFindPurchaseInvoicePositionHandler } from '@app/business-partner-portal/purchase-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-position')
@Controller('business-partner-portal/purchase-invoice-position/find')
@Auth('businessPartnerPortal.purchaseInvoicePosition.get')
export class BusinessPartnerPortalFindPurchaseInvoicePositionController {
  constructor(private readonly handler: BusinessPartnerPortalFindPurchaseInvoicePositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find purchase-invoice-position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPurchaseInvoicePositionDto,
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
