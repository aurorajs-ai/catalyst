/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionDto } from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalGetFiscalPositionsHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-positions/get')
@Auth('businessPartnerPortal.fiscalPosition.get')
export class BusinessPartnerPortalGetFiscalPositionsController {
  constructor(private readonly handler: BusinessPartnerPortalGetFiscalPositionsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get fiscal-positions according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalFiscalPositionDto],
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
