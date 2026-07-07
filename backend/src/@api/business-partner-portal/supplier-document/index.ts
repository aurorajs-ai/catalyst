/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateSupplierDocumentDto } from './dto/business-partner-portal-create-supplier-document.dto';
export { BusinessPartnerPortalSupplierDocumentDto } from './dto/business-partner-portal-supplier-document.dto';
export { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from './dto/business-partner-portal-update-supplier-document-by-id.dto';
export { BusinessPartnerPortalUpdateSupplierDocumentsDto } from './dto/business-partner-portal-update-supplier-documents.dto';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateSupplierDocumentController,
  BusinessPartnerPortalCreateSupplierDocumentTenantController,
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantController,
  BusinessPartnerPortalDeleteSupplierDocumentByIdController,
  BusinessPartnerPortalFindByIdSupplierDocumentTenantController,
  BusinessPartnerPortalFindSupplierDocumentByIdController,
  BusinessPartnerPortalFindSupplierDocumentController,
  BusinessPartnerPortalGetSupplierDocumentsController,
  BusinessPartnerPortalPaginateSupplierDocumentsController,
  BusinessPartnerPortalPaginateSupplierDocumentTenantController,
  BusinessPartnerPortalRecoverSupplierDocumentController,
  BusinessPartnerPortalRejectSupplierDocumentController,
  BusinessPartnerPortalUpdateSupplierDocumentByIdController,
  BusinessPartnerPortalUploadFilesSupplierDocumentController,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantController,
  BusinessPartnerPortalValidateSupplierDocumentController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateSupplierDocumentResolver,
  BusinessPartnerPortalCreateSupplierDocumentTenantResolver,
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantResolver,
  BusinessPartnerPortalDeleteSupplierDocumentByIdResolver,
  BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver,
  BusinessPartnerPortalFindSupplierDocumentByIdResolver,
  BusinessPartnerPortalFindSupplierDocumentResolver,
  BusinessPartnerPortalGetSupplierDocumentsResolver,
  BusinessPartnerPortalPaginateSupplierDocumentsResolver,
  BusinessPartnerPortalPaginateSupplierDocumentTenantResolver,
  BusinessPartnerPortalRecoverSupplierDocumentResolver,
  BusinessPartnerPortalRejectSupplierDocumentResolver,
  BusinessPartnerPortalUpdateSupplierDocumentByIdResolver,
  BusinessPartnerPortalUploadFilesSupplierDocumentResolver,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver,
  BusinessPartnerPortalValidateSupplierDocumentResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateSupplierDocumentTenantController } from './controllers/business-partner-portal-create-supplier-document-tenant.controller';
import { BusinessPartnerPortalCreateSupplierDocumentController } from './controllers/business-partner-portal-create-supplier-document.controller';
import { BusinessPartnerPortalDeleteByIdSupplierDocumentTenantController } from './controllers/business-partner-portal-delete-by-id-supplier-document-tenant.controller';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdController } from './controllers/business-partner-portal-delete-supplier-document-by-id.controller';
import { BusinessPartnerPortalFindByIdSupplierDocumentTenantController } from './controllers/business-partner-portal-find-by-id-supplier-document-tenant.controller';
import { BusinessPartnerPortalFindSupplierDocumentByIdController } from './controllers/business-partner-portal-find-supplier-document-by-id.controller';
import { BusinessPartnerPortalFindSupplierDocumentController } from './controllers/business-partner-portal-find-supplier-document.controller';
import { BusinessPartnerPortalGetSupplierDocumentsController } from './controllers/business-partner-portal-get-supplier-documents.controller';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantController } from './controllers/business-partner-portal-paginate-supplier-document-tenant.controller';
import { BusinessPartnerPortalPaginateSupplierDocumentsController } from './controllers/business-partner-portal-paginate-supplier-documents.controller';
import { BusinessPartnerPortalRecoverSupplierDocumentController } from './controllers/business-partner-portal-recover-supplier-document.controller';
import { BusinessPartnerPortalRejectSupplierDocumentController } from './controllers/business-partner-portal-reject-supplier-document.controller';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdController } from './controllers/business-partner-portal-update-supplier-document-by-id.controller';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantController } from './controllers/business-partner-portal-upload-files-supplier-document-tenant.controller';
import { BusinessPartnerPortalUploadFilesSupplierDocumentController } from './controllers/business-partner-portal-upload-files-supplier-document.controller';
import { BusinessPartnerPortalValidateSupplierDocumentController } from './controllers/business-partner-portal-validate-supplier-document.controller';

// 5 - import resolvers
import { BusinessPartnerPortalCreateSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-create-supplier-document-tenant.resolver';
import { BusinessPartnerPortalCreateSupplierDocumentResolver } from './resolvers/business-partner-portal-create-supplier-document.resolver';
import { BusinessPartnerPortalDeleteByIdSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-delete-by-id-supplier-document-tenant.resolver';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-delete-supplier-document-by-id.resolver';
import { BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-find-by-id-supplier-document-tenant.resolver';
import { BusinessPartnerPortalFindSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-find-supplier-document-by-id.resolver';
import { BusinessPartnerPortalFindSupplierDocumentResolver } from './resolvers/business-partner-portal-find-supplier-document.resolver';
import { BusinessPartnerPortalGetSupplierDocumentsResolver } from './resolvers/business-partner-portal-get-supplier-documents.resolver';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-paginate-supplier-document-tenant.resolver';
import { BusinessPartnerPortalPaginateSupplierDocumentsResolver } from './resolvers/business-partner-portal-paginate-supplier-documents.resolver';
import { BusinessPartnerPortalRecoverSupplierDocumentResolver } from './resolvers/business-partner-portal-recover-supplier-document.resolver';
import { BusinessPartnerPortalRejectSupplierDocumentResolver } from './resolvers/business-partner-portal-reject-supplier-document.resolver';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-update-supplier-document-by-id.resolver';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-upload-files-supplier-document-tenant.resolver';
import { BusinessPartnerPortalUploadFilesSupplierDocumentResolver } from './resolvers/business-partner-portal-upload-files-supplier-document.resolver';
import { BusinessPartnerPortalValidateSupplierDocumentResolver } from './resolvers/business-partner-portal-validate-supplier-document.resolver';

export const BusinessPartnerPortalSupplierDocumentApiControllers = [
  BusinessPartnerPortalCreateSupplierDocumentController,
  BusinessPartnerPortalPaginateSupplierDocumentsController,
  BusinessPartnerPortalGetSupplierDocumentsController,
  BusinessPartnerPortalFindSupplierDocumentByIdController,
  BusinessPartnerPortalFindSupplierDocumentController,
  BusinessPartnerPortalUpdateSupplierDocumentByIdController,
  BusinessPartnerPortalDeleteSupplierDocumentByIdController,
  BusinessPartnerPortalPaginateSupplierDocumentTenantController,
  BusinessPartnerPortalFindByIdSupplierDocumentTenantController,
  BusinessPartnerPortalCreateSupplierDocumentTenantController,
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantController,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantController,
  BusinessPartnerPortalUploadFilesSupplierDocumentController,
  BusinessPartnerPortalRejectSupplierDocumentController,
  BusinessPartnerPortalValidateSupplierDocumentController,
  BusinessPartnerPortalRecoverSupplierDocumentController,
];

export const BusinessPartnerPortalSupplierDocumentApiResolvers = [
  BusinessPartnerPortalCreateSupplierDocumentResolver,
  BusinessPartnerPortalPaginateSupplierDocumentsResolver,
  BusinessPartnerPortalGetSupplierDocumentsResolver,
  BusinessPartnerPortalFindSupplierDocumentByIdResolver,
  BusinessPartnerPortalFindSupplierDocumentResolver,
  BusinessPartnerPortalUpdateSupplierDocumentByIdResolver,
  BusinessPartnerPortalDeleteSupplierDocumentByIdResolver,
  BusinessPartnerPortalPaginateSupplierDocumentTenantResolver,
  BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver,
  BusinessPartnerPortalCreateSupplierDocumentTenantResolver,
  BusinessPartnerPortalDeleteByIdSupplierDocumentTenantResolver,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver,
  BusinessPartnerPortalUploadFilesSupplierDocumentResolver,
  BusinessPartnerPortalRejectSupplierDocumentResolver,
  BusinessPartnerPortalValidateSupplierDocumentResolver,
  BusinessPartnerPortalRecoverSupplierDocumentResolver,
];
