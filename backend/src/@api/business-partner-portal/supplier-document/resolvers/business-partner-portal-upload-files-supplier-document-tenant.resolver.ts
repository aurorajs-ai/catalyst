/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdInput } from '@api/graphql';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler } from '@app/business-partner-portal/supplier-document';
import { Auth } from '@aurora/decorators';
import { Auditing, AuditingMeta, QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Mutation, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.supplierDocument.update')
export class BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver {
  constructor(
    private readonly handler: BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler,
  ) {}

  @Mutation('businessPartnerPortalUploadFilesSupplierDocumentTenant')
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
