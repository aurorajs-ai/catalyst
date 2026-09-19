/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/sales-invoice-position.aurora.yaml
 */
import { BusinessPartnerPortalSalesInvoicePositionDto } from '@api/business-partner-portal/sales-invoice-position/index.js';
import { BusinessPartnerPortalDeleteSalesInvoicePositionByIdHandler } from '@app/business-partner-portal/sales-invoice-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] sales-invoice-position')
@Controller('business-partner-portal/sales-invoice-position/delete')
@Auth('businessPartnerPortal.salesInvoicePosition.delete')
export class BusinessPartnerPortalDeleteSalesInvoicePositionByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteSalesInvoicePositionByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete sales-invoice-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalSalesInvoicePositionDto,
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
