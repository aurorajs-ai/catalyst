/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocumentDto } from '@api/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalFindSupplierDocumentHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiBody, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/find')
@Auth('businessPartnerPortal.supplierDocument.get')
export class BusinessPartnerPortalFindSupplierDocumentController {
  constructor(private readonly handler: BusinessPartnerPortalFindSupplierDocumentHandler) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Find supplier-document according to query' })
  @ApiOkResponse({
    description: 'The record has been successfully created.',
    type: BusinessPartnerPortalSupplierDocumentDto,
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
