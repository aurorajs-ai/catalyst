/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import {
  BusinessPartnerPortalCreateSalesInvoicePositionDto,
  BusinessPartnerPortalSalesInvoicePositionDto,
} from '@api/business-partner-portal/sales-invoice-position/index.js';
import { BusinessPartnerPortalCreateSalesInvoicePositionHandler } from '@app/business-partner-portal/sales-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] sales-invoice-position')
@Controller('business-partner-portal/sales-invoice-position/create')
@Auth('businessPartnerPortal.salesInvoicePosition.create')
export class BusinessPartnerPortalCreateSalesInvoicePositionController {
  constructor(private readonly handler: BusinessPartnerPortalCreateSalesInvoicePositionHandler) {}

  @Post()
  @ApiOperation({ summary: 'Create sales-invoice-position' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalSalesInvoicePositionDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreateSalesInvoicePositionDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
