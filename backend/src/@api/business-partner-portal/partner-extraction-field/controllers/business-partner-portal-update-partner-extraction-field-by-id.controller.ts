/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionFieldDto,
  BusinessPartnerPortalUpdatePartnerExtractionFieldByIdDto,
} from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldByIdHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-field/update')
@Auth('businessPartnerPortal.partnerExtractionField.update')
export class BusinessPartnerPortalUpdatePartnerExtractionFieldByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-extraction-field by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdatePartnerExtractionFieldByIdDto,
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
