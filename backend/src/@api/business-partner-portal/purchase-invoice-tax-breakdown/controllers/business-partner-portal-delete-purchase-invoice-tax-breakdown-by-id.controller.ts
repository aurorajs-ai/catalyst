/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-tax-breakdown.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto } from '@api/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdHandler } from '@app/business-partner-portal/purchase-invoice-tax-breakdown/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-tax-breakdown')
@Controller('business-partner-portal/purchase-invoice-tax-breakdown/delete')
@Auth('businessPartnerPortal.purchaseInvoiceTaxBreakdown.delete')
export class BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePurchaseInvoiceTaxBreakdownByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete purchase-invoice-tax-breakdown by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPurchaseInvoiceTaxBreakdownDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
