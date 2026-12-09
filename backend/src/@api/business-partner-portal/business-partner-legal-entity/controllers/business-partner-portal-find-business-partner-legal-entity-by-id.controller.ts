/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntityDto } from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partner-legal-entity/find')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.get')
export class BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalFindBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Post(':businessPartnerId/:legalEntityId')
  @HttpCode(200)
  @ApiOperation({ summary: 'Find business-partner-legal-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully requested.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  })
  async main(
    @Param('businessPartnerId') businessPartnerId: string,
    @Param('legalEntityId') legalEntityId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(businessPartnerId, legalEntityId, constraint, {
      timezone,
    });
  }
}
