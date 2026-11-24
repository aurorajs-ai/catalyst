/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateFieldDto,
  BusinessPartnerPortalUpdateExtractionTemplateFieldsDto,
} from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldsHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-fields/update')
@Auth('businessPartnerPortal.extractionTemplateField.update')
export class BusinessPartnerPortalUpdateExtractionTemplateFieldsController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateExtractionTemplateFieldsHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update extraction-template-fields' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalExtractionTemplateFieldDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdateExtractionTemplateFieldsDto,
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
