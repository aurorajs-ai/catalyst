/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/business-partner-legal-entity.module.yaml
 */
import { BusinessPartnerPortalBusinessPartnerLegalEntityDto } from '@api/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdHandler } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] business-partner-legal-entity')
@Controller('business-partner-portal/business-partner-legal-entity/delete')
@Auth('businessPartnerPortal.businessPartnerLegalEntity.delete')
export class BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdController {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteBusinessPartnerLegalEntityByIdHandler,
  ) {}

  @Delete(':businessPartnerId/:legalEntityId')
  @ApiOperation({ summary: 'Delete business-partner-legal-entity by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalBusinessPartnerLegalEntityDto,
  })
  async main(
    @Param('businessPartnerId') businessPartnerId: string,
    @Param('legalEntityId') legalEntityId: string,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ) {
    return await this.handler.main(businessPartnerId, legalEntityId, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
