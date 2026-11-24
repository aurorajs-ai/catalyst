/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-extraction-field.module.yaml
 */
import { BusinessPartnerPortalLegalEntityExtractionFieldDto } from '@api/business-partner-portal/legal-entity-extraction-field/index.js';
import { BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdHandler } from '@app/business-partner-portal/legal-entity-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-extraction-field')
@Controller('business-partner-portal/legal-entity-extraction-field/delete')
@Auth('businessPartnerPortal.legalEntityExtractionField.delete')
export class BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteLegalEntityExtractionFieldByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete legal-entity-extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalLegalEntityExtractionFieldDto,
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
