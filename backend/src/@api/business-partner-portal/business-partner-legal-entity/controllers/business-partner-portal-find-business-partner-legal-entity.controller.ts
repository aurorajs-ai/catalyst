/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntityDto } from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partner-legal-entity/find')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.get')
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindBusinessPartnerLegalEntityHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find business-partner-legal-entity according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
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
