/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  CurrentAccount,
  Pagination,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/tenant/paginate')
@Auth('businessPartnerPortal.tenantSupplierDocument.get')
export class BusinessPartnerPortalPaginateSupplierDocumentTenantController {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
  ) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({ summary: 'Paginate the supplier-documents of the caller tenants' })
  @ApiOkResponse({ description: 'The records has been paginated successfully.', type: Pagination })
  @ApiQuery({ name: 'queryStatement', type: Object })
  @ApiQuery({ name: 'constraint', type: Object })
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: 1,
    fieldSchema: BusinessPartnerPortalSupplierDocumentFieldSchema,
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Body('query') queryStatement?: QueryStatement,
    @Body('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ) {
    return await this.handler.main(account, queryStatement, constraint, {
      timezone,
    });
  }
}
