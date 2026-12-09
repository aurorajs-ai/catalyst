/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
import { BusinessPartnerPortalLegalEntityContactDto } from '@api/business-partner-portal/legal-entity-contact/index.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdHandler } from '@app/business-partner-portal/legal-entity-contact/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Delete, Param } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] legal-entity-contact')
@Controller('business-partner-portal/legal-entity-contact/delete')
@Auth('businessPartnerPortal.legalEntityContact.delete')
export class BusinessPartnerPortalDeleteLegalEntityContactByIdController {
  constructor(private readonly handler: BusinessPartnerPortalDeleteLegalEntityContactByIdHandler) {}

  @Delete(':id')
  @ApiOperation({ summary: 'Delete legal-entity-contact by id' })
  @ApiOkResponse({
    description: 'The record has been deleted successfully.',
    type: BusinessPartnerPortalLegalEntityContactDto,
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
