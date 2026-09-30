/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownDto,
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
} from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdown/create')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.create')
export class BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create purchase-invoice-tax-breakdown' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePurchaseInvoiceTaxBreakdownDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
