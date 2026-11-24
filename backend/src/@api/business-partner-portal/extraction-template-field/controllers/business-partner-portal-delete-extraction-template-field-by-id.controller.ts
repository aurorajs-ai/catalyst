/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-template-field.module.yaml
 */
import { BusinessPartnerPortalExtractionTemplateFieldDto } from '@api/business-partner-portal/extraction-template-field/index.js';
import { BusinessPartnerPortalDeleteExtractionTemplateFieldByIdHandler } from '@app/business-partner-portal/extraction-template-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-template-field')
@Controller('business-partner-portal/extraction-template-field/delete')
@Auth('businessPartnerPortal.extractionTemplateField.delete')
export class BusinessPartnerPortalDeleteExtractionTemplateFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteExtractionTemplateFieldByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete extraction-template-field by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalExtractionTemplateFieldDto,
  })
  async main(
    @Param('id') id: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(id, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
