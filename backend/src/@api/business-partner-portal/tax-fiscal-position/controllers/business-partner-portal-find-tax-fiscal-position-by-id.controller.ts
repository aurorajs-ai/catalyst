/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPositionDto } from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalFindTaxFiscalPositionByIdHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/tax-fiscal-position/find')
@Auth('businessPartnerPortal.taxFiscalPosition.get')
export class BusinessPartnerPortalFindTaxFiscalPositionByIdController {
  constructor(private readonly handler: BusinessPartnerPortalFindTaxFiscalPositionByIdHandler) {}

  @Post(':taxId/:fiscalPositionId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tax-fiscal-position by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  async main(
    @Param('taxId') taxId: string,
    @Param('fiscalPositionId') fiscalPositionId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(taxId, fiscalPositionId, constraint, {
      timezone,
    });
  }
}
