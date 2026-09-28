/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/fiscal-position.aurora.yaml
 */
import { BusinessPartnerPortalFiscalPositionDto } from '@api/business-partner-portal/fiscal-position/index.js';
import { BusinessPartnerPortalFindFiscalPositionHandler } from '@app/business-partner-portal/fiscal-position/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] fiscal-position')
@Controller('business-partner-portal/fiscal-position/find')
@Auth('businessPartnerPortal.fiscalPosition.get')
export class BusinessPartnerPortalFindFiscalPositionController {
  constructor(private readonly handler: BusinessPartnerPortalFindFiscalPositionHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find fiscal-position according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalFiscalPositionDto,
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
