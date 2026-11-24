/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import { BusinessPartnerPortalPartnerExtractionFieldDto } from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalDeletePartnerExtractionFieldByIdHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-field/delete')
@Auth('businessPartnerPortal.partnerExtractionField.delete')
export class BusinessPartnerPortalDeletePartnerExtractionFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeletePartnerExtractionFieldByIdHandler,
  ) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete partner-extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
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
