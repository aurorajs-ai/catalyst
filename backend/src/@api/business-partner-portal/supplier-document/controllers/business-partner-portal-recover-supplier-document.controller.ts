/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from '@api/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalRecoverSupplierDocumentHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, Post } from '@nestjs/common';
import { ApiCreatedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/recover')
@Auth('businessPartnerPortal.supplierDocument.update')
export class BusinessPartnerPortalRecoverSupplierDocumentController {
  constructor(private readonly handler: BusinessPartnerPortalRecoverSupplierDocumentHandler) {}

  @Post()
  @ApiOperation({ summary: 'recover supplier-document' })
  @ApiCreatedResponse({
    description: 'The operation has been successfully executed.',
    type: Boolean,
  })
  async main(
    @Body() payload: BusinessPartnerPortalUpdateSupplierDocumentByIdDto,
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
