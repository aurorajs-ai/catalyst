/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import {
  BusinessPartnerPortalLegalEntityDto,
  BusinessPartnerPortalUpdateLegalEntityByIdDto,
} from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalUpdateLegalEntityByIdHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Put } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/update')
@Auth('businessPartnerPortal.legalEntity.update')
export class BusinessPartnerPortalUpdateLegalEntityByIdController {
  constructor(private readonly handler: BusinessPartnerPortalUpdateLegalEntityByIdHandler) {}

  @Put()
  @ApiOperation({ summary: 'Update legal-entity by id' })
  @ApiOkResponse({
    description: 'The record has been successfully updated.',
    type: BusinessPartnerPortalLegalEntityDto,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateLegalEntityByIdDto,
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
