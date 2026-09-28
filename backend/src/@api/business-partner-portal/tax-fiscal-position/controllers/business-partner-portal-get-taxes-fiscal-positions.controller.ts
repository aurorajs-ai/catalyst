/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/tax-fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalTaxFiscalPositionDto } from '@api/business-partner-portal/tax-fiscal-position/index.js';
import { BusinessPartnerPortalGetTaxesFiscalPositionsHandler } from '@app/business-partner-portal/tax-fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] tax-fiscal-position')
@Controller('business-partner-portal/taxes-fiscal-positions/get')
@Auth('businessPartnerPortal.taxFiscalPosition.get')
export class BusinessPartnerPortalGetTaxesFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalGetTaxesFiscalPositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get taxes-fiscal-positions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalTaxFiscalPositionDto],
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
