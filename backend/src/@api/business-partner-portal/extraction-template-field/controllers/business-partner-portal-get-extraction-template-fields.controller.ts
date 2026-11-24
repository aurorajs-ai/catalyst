/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateFieldDto } from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalGetExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-fields/get')
@Auth('businessPartnerPortal.extractionTemplateField.get')
export class BusinessPartnerPortalGetExtractionTemplateFieldsController {
  constructor(private readonly handler: BusinessPartnerPortalGetExtractionTemplateFieldsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get extraction-template-fields according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalExtractionTemplateFieldDto],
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
