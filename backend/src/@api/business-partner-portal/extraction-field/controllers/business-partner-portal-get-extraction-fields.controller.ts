/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionFieldDto } from '@api/business-partner-portal/extraction-field/index.js';
import { BusinessPartnerPortalGetExtractionFieldsHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-field')
@Controller('business-partner-portal/extraction-fields/get')
@Auth('businessPartnerPortal.extractionField.get')
export class BusinessPartnerPortalGetExtractionFieldsController {
  constructor(private readonly handler: BusinessPartnerPortalGetExtractionFieldsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get extraction-fields according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalExtractionFieldDto],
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
