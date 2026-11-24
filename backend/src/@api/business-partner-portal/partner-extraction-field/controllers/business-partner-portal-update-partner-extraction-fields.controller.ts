/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-extraction-field.module.yaml
 */
import {
  BusinessPartnerPortalPartnerExtractionFieldDto,
  BusinessPartnerPortalUpdatePartnerExtractionFieldsDto,
} from '@api/business-partner-portal/partner-extraction-field/index.js';
import { BusinessPartnerPortalUpdatePartnerExtractionFieldsHandler } from '@app/business-partner-portal/partner-extraction-field/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] partner-extraction-field')
@Controller('business-partner-portal/partner-extraction-fields/update')
@Auth('businessPartnerPortal.partnerExtractionField.update')
export class BusinessPartnerPortalUpdatePartnerExtractionFieldsController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdatePartnerExtractionFieldsHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update partner-extraction-fields' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalPartnerExtractionFieldDto,
  })
  async main(
    @Body('payload') payload: BusinessPartnerPortalUpdatePartnerExtractionFieldsDto,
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
