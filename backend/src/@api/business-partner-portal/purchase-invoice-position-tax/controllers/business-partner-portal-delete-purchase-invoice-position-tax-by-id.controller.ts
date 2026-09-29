/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import { BusinessPartnerPortalPurchaseInvoicePositionTaxDto } from '@api/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-position-tax')
@Controller('business-partner-portal/purchase-invoice-position-tax/delete')
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.delete')
export class BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete purchase-invoice-position-tax by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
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
