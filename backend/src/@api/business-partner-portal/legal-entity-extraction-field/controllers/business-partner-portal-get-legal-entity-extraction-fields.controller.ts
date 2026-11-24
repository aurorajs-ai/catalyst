/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionFieldDto } from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-extraction-field')
@Controller('business-partner-portal/legal-entity-extraction-fields/get')
@Auth('businessPartnerPortal.legalEntityExtractionField.get')
export class BusinessPartnerPortalGetLegalEntityExtractionFieldsController {
  constructor(
    private readonly handler: BusinessPartnerPortalGetLegalEntityExtractionFieldsHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get legal-entity-extraction-fields according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalLegalEntityExtractionFieldDto],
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
