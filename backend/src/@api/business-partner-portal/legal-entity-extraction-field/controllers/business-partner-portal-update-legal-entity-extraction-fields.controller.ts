/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionFieldDto,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldsDto,
} from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldsHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-extraction-field')
@Controller('business-partner-portal/legal-entity-extraction-fields/update')
@Auth('businessPartnerPortal.legalEntityExtractionField.update')
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldsController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update legal-entity-extraction-fields' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalLegalEntityExtractionFieldDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldsDto,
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
