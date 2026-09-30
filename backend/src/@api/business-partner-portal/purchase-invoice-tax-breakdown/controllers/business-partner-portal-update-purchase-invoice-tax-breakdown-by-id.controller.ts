/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
  BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdDto,
} from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdown/update')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.update')
export class BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update purchase-invoice-tax-breakdown by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePurchaseInvoiceTaxBreakdownByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
