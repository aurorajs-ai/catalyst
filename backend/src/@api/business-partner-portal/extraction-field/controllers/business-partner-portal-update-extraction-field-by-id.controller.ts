/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalExtractionFieldDto,
  BusinessPartnerPortalUpdateExtractionFieldByIdDto,
} from '@api/business-partner-portal/extraction-field/index.js';
import { BusinessPartnerPortalUpdateExtractionFieldByIdHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] extraction-field')
@Controller('business-partner-portal/extraction-field/update')
@Auth('businessPartnerPortal.extractionField.update')
export class BusinessPartnerPortalUpdateExtractionFieldByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateExtractionFieldByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalExtractionFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateExtractionFieldByIdDto,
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
