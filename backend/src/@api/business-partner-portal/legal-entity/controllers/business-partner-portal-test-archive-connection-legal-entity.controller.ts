/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BusinessPartnerPortalTestArchiveConnectionResultDto } from '../dto/business-partner-portal-test-archive-connection-result.dto.js';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/test-archive-connection')
@Auth('businessPartnerPortal.legalEntity.update')
export class BusinessPartnerPortalTestArchiveConnectionLegalEntityController {
  constructor(
    private readonly handler: BusinessPartnerPortalTestArchiveConnectionLegalEntityHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'test-archive-connection legal-entity' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalTestArchiveConnectionResultDto,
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
