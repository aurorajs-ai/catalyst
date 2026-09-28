/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPositionDto } from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalFindTaxFiscalPositionHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/tax-fiscal-position/find')
@Auth('businessPartnerPortal.taxFiscalPosition.get')
export class BusinessPartnerPortalFindTaxFiscalPositionController {
  constructor(private readonly handler: BusinessPartnerPortalFindTaxFiscalPositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find tax-fiscal-position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalTaxFiscalPositionDto,
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
