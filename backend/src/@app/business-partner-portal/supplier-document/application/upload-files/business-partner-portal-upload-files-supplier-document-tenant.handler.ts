/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from '@api/business-partner-portal/supplier-document';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdInput } from '@api/graphql';
import { HandlerMeta, QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

@Injectable()
export class BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler {
  // TODO: inject services needed for this operation
  constructor() {}

  async main(
    payload:
      | BusinessPartnerPortalUpdateSupplierDocumentByIdInput
      | BusinessPartnerPortalUpdateSupplierDocumentByIdDto,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<boolean> {
    // TODO: implement business logic
    return true;
  }
}
