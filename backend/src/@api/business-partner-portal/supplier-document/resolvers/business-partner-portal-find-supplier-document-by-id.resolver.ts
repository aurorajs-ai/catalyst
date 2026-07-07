/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalSupplierDocument } from '@api/graphql';
import { BusinessPartnerPortalFindSupplierDocumentByIdHandler } from '@app/business-partner-portal/supplier-document';
import { Auth } from '@aurora/decorators';
import { QueryStatement, Timezone } from '@aurorajs.dev/core-back';
import { Args, Query, Resolver } from '@nestjs/graphql';

@Resolver()
@Auth('businessPartnerPortal.supplierDocument.get')
export class BusinessPartnerPortalFindSupplierDocumentByIdResolver {
  constructor(private readonly handler: BusinessPartnerPortalFindSupplierDocumentByIdHandler) {}

  @Query('businessPartnerPortalFindSupplierDocumentById')
  async main(
    @Args('id') id: string,
    @Args('constraint') constraint?: QueryStatement,
    @Timezone() timezone?: string,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    return await this.handler.main(id, constraint, {
      timezone,
    });
  }
}
