/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/purchase-invoice-position-tax.aurora.yaml
 */
import {
  BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
  BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdDto,
} from '@api/business-partner-portal/purchase-invoice-position-tax/index.js';
import { BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdHandler } from '@app/business-partner-portal/purchase-invoice-position-tax/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] purchase-invoice-position-tax')
@Controller('business-partner-portal/purchase-invoice-position-tax/update')
@Auth('businessPartnerPortal.purchaseInvoicePositionTax.update')
export class BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update purchase-invoice-position-tax by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPurchaseInvoicePositionTaxDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePurchaseInvoicePositionTaxByIdDto,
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
