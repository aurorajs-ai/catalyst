/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntityDto } from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partners-legal-entities/delete')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.delete')
export class BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteBusinessPartnersLegalEntitiesHandler,
  ) {}

  @Delete()
  @ApiOperation({ summary: 'Delete business-partners-legal-entities in batch according to query' })
  @ApiOkResponse({
    description: 'The records has been deleted successfully.',
    type: [BusinessPartnerPortalBusinessPartnerLegalEntityDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
