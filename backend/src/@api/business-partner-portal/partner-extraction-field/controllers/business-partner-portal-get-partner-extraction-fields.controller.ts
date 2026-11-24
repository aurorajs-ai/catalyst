/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionFieldDto } from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalGetPartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-fields/get')
@Auth('businessPartnerPortal.partnerExtractionField.get')
export class BusinessPartnerPortalGetPartnerExtractionFieldsController {
  constructor(private readonly handler: BusinessPartnerPortalGetPartnerExtractionFieldsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get partner-extraction-fields according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalPartnerExtractionFieldDto],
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
