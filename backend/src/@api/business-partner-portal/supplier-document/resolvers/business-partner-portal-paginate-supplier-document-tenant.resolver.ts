/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.supplierDocument.get')
export class BusinessPartnerPortalPaginateSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
  ) {}

  @Query('businessPartnerPortalPaginateSupplierDocumentTenant')
  async main(
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalSupplierDocument[]> {
    return await this.handler.main(queryStatement, constraint, {
      timezone,
    });
  }
}
