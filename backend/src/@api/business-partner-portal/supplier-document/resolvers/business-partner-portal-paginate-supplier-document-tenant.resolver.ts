/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { IamAccount, Pagination } from '@api/graphql.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import {
  CurrentAccount,
  QueryStatement,
  TenantConstraint,
  Timezone,
} from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.tenantSupplierDocument.get')
export class BusinessPartnerPortalPaginateSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalPaginateSupplierDocumentTenantHandler,
  ) {}

  @Query('businessPartnerPortalPaginateSupplierDocumentTenant')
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
    @Args('query') queryStatement?: QueryStatement,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<Pagination> {
    return await this.handler.main(account, queryStatement, constraint, {
      timezone,
    });
  }
}
