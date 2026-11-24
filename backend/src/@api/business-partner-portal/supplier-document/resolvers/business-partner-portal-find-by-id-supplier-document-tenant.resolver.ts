/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { BusinessPartnerPortalSupplierDocument, IamAccount } from '@api/graphql.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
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
export class BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalFindByIdSupplierDocumentTenantHandler,
  ) {}

  @Query('businessPartnerPortalFindByIdSupplierDocumentTenant')
  @TenantConstraint({
    accountIndex: 0,
    constraintIndex: 2,
    targetProperty: 'tenantId',
    isArray: false,
    nullable: false,
    queryStatementIndex: null,
    fieldSchema: BusinessPartnerPortalSupplierDocumentFieldSchema,
  })
  async main(
    @CurrentAccount() account: IamAccount,
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    return await this.handler.main(account, id, constraint, {
      timezone,
    });
  }
}
