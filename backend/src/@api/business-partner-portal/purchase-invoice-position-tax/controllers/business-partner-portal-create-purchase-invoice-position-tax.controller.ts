/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import {
  BusinessPartnerPortalCreatePurchaseInvoicePositionTaxDto,
  BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
} from '@api/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalCreatePurchaseInvoicePositionTaxHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-position-tax')
@Controller('business-partner-portal/purchase-invoice-position-tax/create')
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.create')
export class BusinessPartnerPortalCreatePurchaseInvoicePositionTaxController {
  constructor(
    private readonly handler: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create purchase-invoice-position-tax' })
  @ApiCreatedResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalCreatePurchaseInvoicePositionTaxDto,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
