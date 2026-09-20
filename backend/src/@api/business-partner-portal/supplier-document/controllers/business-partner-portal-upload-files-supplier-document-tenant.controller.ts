/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import { Auth } from '@aurora/decorators/index.js';
import { Controller, NotImplementedException, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

// GraphQL-only, by design — see business-partner-portal-upload-files-supplier-document.controller.ts.
//
// @Auth('businessPartnerPortal.supplierDocument.update') — NOT `.create`.
// Matches the tenant resolver (BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver)
// and the BC convention: every tenant-facing mutation on this aggregate uses
// `.update`; `.create` is reserved for the ADMIN transport, which trusts a
// client-supplied businessPartnerId/tenantId.
@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/tenant/upload-files')
@Auth('businessPartnerPortal.supplierDocument.update')
export class BusinessPartnerPortalUploadFilesSupplierDocumentTenantController {
  @Post()
  @ApiOperation({
    summary: 'upload-files supplier-document tenant (GraphQL-only — not implemented over REST)',
  })
  main(): never {
    throw new NotImplementedException(
      'businessPartnerPortalUploadFilesSupplierDocumentTenant is GraphQL-only. Use the ' +
        'businessPartnerPortalUploadFilesSupplierDocumentTenant mutation (multipart via graphql-upload).',
    );
  }
}
