/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocumentDto } from '@api/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalGetSupplierDocumentsHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-documents/get')
@Auth('businessPartnerPortal.supplierDocument.get')
export class BusinessPartnerPortalGetSupplierDocumentsController {
  constructor(private readonly handler: BusinessPartnerPortalGetSupplierDocumentsHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Get supplier-documents according to query' })
  @ApiOkResponse({
    description: 'The records has been found successfully.',
    type: [BusinessPartnerPortalSupplierDocumentDto],
  })
  @ApiBody({ type: Object })
  @ApiQuery({ name: 'query', type: Object })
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
