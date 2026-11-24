/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionFieldDto } from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalFindPartnerExtractionFieldHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-field/find')
@Auth('businessPartnerPortal.partnerExtractionField.get')
export class BusinessPartnerPortalFindPartnerExtractionFieldController {
  constructor(private readonly handler: BusinessPartnerPortalFindPartnerExtractionFieldHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find partner-extraction-field according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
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
