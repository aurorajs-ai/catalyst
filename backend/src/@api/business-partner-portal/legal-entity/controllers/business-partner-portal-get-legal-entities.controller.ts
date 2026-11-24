/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalGetLegalEntitiesHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { ContentLanguage, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entities/get')
@Auth('businessPartnerPortal.legalEntity.get')
export class BusinessPartnerPortalGetLegalEntitiesController {
  constructor(private readonly handler: BusinessPartnerPortalGetLegalEntitiesHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get legal-entities according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalLegalEntityDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @ContentLanguage() contentLanguage?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      meta: { contentLanguage },
    });
  }
}
