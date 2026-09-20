/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdInput } from '@api/graphql.js';
import { BusinessPartnerPortalDeleteByIdSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document/index.js';
import { Auth } from '@aurora/decorators/index.js';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.supplierDocument.update')
export class BusinessPartnerPortalDeleteByIdSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalDeleteByIdSupplierDocumentTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalDeleteByIdSupplierDocumentTenant')
  async main(
    @Args('payload') payload: BusinessPartnerPortalUpdateSupplierDocumentByIdInput,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
    @Auditing() auditing?: AuditingMeta,
  ): Promise<boolean> {
    return await this.handler.main(payload, constraint, {
      timezone,
      repositoryOptions: { auditing },
    });
  }
}
