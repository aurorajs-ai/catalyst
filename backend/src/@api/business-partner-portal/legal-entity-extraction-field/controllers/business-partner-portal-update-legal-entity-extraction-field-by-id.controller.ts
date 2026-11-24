/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityExtractionFieldDto,
  BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdDto,
} from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-extraction-field')
@Controller('business-partner-portal/legal-entity-extraction-field/update')
@Auth('businessPartnerPortal.legalEntityExtractionField.update')
export class BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update legal-entity-extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalLegalEntityExtractionFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateLegalEntityExtractionFieldByIdDto,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
