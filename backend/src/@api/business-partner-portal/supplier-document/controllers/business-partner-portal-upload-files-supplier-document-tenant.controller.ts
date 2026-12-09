/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { Auth } from '@aurora/decorators/index.js';
import { Controller, NotImplementedException, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

// GraphQL-only, by design — see business-partner-portal-upload-files-supplier-document.controller.ts.
//
// @Auth('businessPartnerPortal.tenantSupplierDocument.create') — the portal's own permission,
// separate from the admin `.supplierDocument.*` set. Matches the tenant resolver
// (BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver); the ADMIN transport trusts a
// client-supplied businessPartnerId/tenantId and keeps `.supplierDocument.create`.
@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/tenant/upload-files')
@Auth('businessPartnerPortal.tenantSupplierDocument.create')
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
