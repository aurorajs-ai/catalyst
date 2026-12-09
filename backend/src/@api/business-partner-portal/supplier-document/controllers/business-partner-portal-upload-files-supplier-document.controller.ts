/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import { Auth } from '@aurora/decorators/index.js';
import { Controller, NotImplementedException, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

// GraphQL-only, by design: the file payload is a graphql-upload `Upload`
// scalar resolved to a stream in the resolver's ACL mapping (mirrors
// storage-account's own upload mutations, which likewise expose NO REST
// multipart endpoint — see
// @api/storage-account/file-manager/controllers). Multer is deliberately NOT
// added here to keep the two transports on one file-upload mechanism.
@ApiTags('[business-partner-portal] supplier-document')
@Controller('business-partner-portal/supplier-document/upload-files')
@Auth('businessPartnerPortal.supplierDocument.create')
export class BusinessPartnerPortalUploadFilesSupplierDocumentController {
  @Post()
  @ApiOperation({
    summary: 'upload-files supplier-document (GraphQL-only — not implemented over REST)',
  })
  main(): never {
    throw new NotImplementedException(
      'businessPartnerPortalUploadFilesSupplierDocument is GraphQL-only. Use the ' +
        'businessPartnerPortalUploadFilesSupplierDocument mutation (multipart via graphql-upload).',
    );
  }
}
