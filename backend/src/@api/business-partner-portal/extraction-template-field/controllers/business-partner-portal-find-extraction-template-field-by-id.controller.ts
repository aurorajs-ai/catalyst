/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateFieldDto } from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalFindExtractionTemplateFieldByIdHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-field/find')
@Auth('businessPartnerPortal.extractionTemplateField.get')
export class BusinessPartnerPortalFindExtractionTemplateFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindExtractionTemplateFieldByIdHandler,
  ) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find extraction-template-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalExtractionTemplateFieldDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
