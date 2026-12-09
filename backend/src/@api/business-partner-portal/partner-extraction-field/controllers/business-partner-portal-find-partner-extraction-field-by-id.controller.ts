/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionFieldDto } from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldByIdHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-field/find')
@Auth('businessPartnerPortal.partnerExtractionField.get')
export class BusinessPartnerPortalFindPartnerExtractionFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindPartnerExtractionFieldByIdHandler,
  ) {}

  @Post(':id')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find partner-extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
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
