/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionTemplateFieldDto,
  BusinessPartnerPortalUpdateExtractionTemplateFieldByIdDto,
} from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalUpdateExtractionTemplateFieldByIdHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-field/update')
@Auth('businessPartnerPortal.extractionTemplateField.update')
export class BusinessPartnerPortalUpdateExtractionTemplateFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update extraction-template-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalExtractionTemplateFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateExtractionTemplateFieldByIdDto,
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
