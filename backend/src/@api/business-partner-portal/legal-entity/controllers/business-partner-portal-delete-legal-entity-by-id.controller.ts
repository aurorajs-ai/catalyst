/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity.module.yaml
 */
import { BusinessPartnerPortalLegalEntityDto } from '@api/business-partner-portal/legal-entity/index.js';
import { BusinessPartnerPortalDeleteLegalEntityByIdHandler } from '@app/business-partner-portal/legal-entity/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity')
@Controller('business-partner-portal/legal-entity/delete')
@Auth('businessPartnerPortal.legalEntity.delete')
export class BusinessPartnerPortalDeleteLegalEntityByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteLegalEntityByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete legal-entity by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalLegalEntityDto,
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
