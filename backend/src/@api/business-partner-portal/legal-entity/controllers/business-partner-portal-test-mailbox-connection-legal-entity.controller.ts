/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalUpdateLegalEntityByIdDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BusinessPartnerPortalTestMailboxConnectionResultDto } from '../dto/business-partner-portal-test-mailbox-connection-result.dto.js';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/test-mailbox-connection')
@Auth('businessPartnerPortal.legalEntity.update')
export class BusinessPartnerPortalTestMailboxConnectionLegalEntityController {
  constructor(
    private readonly handler: BusinessPartnerPortalTestMailboxConnectionLegalEntityHandler,
  ) {}

  @Post()
  @ApiOperation({ summary: 'test-mailbox-connection legal-entity' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalTestMailboxConnectionResultDto,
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
