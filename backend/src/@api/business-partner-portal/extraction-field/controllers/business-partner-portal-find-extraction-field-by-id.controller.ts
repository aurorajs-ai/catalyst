/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import { BusinessPartnerPortalExtractionFieldDto } from '@api/business-partner-portal/extraction-field/index.js';
import { BusinessPartnerPortalFindExtractionFieldByIdHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-field')
@Controller('business-partner-portal/extraction-field/find')
@Auth('businessPartnerPortal.extractionField.get')
export class BusinessPartnerPortalFindExtractionFieldByIdController {
  constructor(private readonly handler: BusinessPartnerPortalFindExtractionFieldByIdHandler) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalExtractionFieldDto,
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
