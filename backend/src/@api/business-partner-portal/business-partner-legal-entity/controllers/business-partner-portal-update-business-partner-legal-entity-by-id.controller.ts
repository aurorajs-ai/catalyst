/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdDto,
} from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partner-legal-entity/update')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.update')
export class BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Put()
  @ApiOperation({ summary: 'Update business-partner-legal-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdDto,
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
