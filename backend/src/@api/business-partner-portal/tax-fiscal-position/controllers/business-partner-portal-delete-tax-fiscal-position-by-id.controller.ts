/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPositionDto } from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/tax-fiscal-position/delete')
@Auth('businessPartnerPortal.taxFiscalPosition.delete')
export class BusinessPartnerPortalDeleteTaxFiscalPositionByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteTaxFiscalPositionByIdHandler) {}

  @Delete(':taxId/:fiscalPositionId')
  @ApiOperation({ summary: 'Delete tax-fiscal-position by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  async main(
    @Param('taxId') taxId: string,
    @Param('fiscalPositionId') fiscalPositionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(taxId, fiscalPositionId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
