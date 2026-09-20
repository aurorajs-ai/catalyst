/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocumentDto } from '@api/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/tenant/paginate')
@Auth('businessPartnerPortal.supplierDocument.get')
export class BusinessPartnerPortalPaginateSupplierDocumentTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'paginate supplier-document' })
  @ApiOkResponse({
    description: 'The operation has been successfully executed.',
    type: BusinessPartnerPortalSupplierDocumentDto,
  })
  async main(
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
