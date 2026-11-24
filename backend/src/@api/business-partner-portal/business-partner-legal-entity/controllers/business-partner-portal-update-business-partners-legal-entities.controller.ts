/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesDto,
} from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partners-legal-entities/update')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.update')
export class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update business-partners-legal-entities' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesDto,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
