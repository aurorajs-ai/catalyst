/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateSupplierDocumentDto } from './dto/business-partner-portal-create-supplier-document.dto.js';
export { BusinessPartnerPortalSupplierDocumentDto } from './dto/business-partner-portal-supplier-document.dto.js';
export { BusinessPartnerPortalUpdateSupplierDocumentByIdDto } from './dto/business-partner-portal-update-supplier-document-by-id.dto.js';
export { BusinessPartnerPortalUpdateSupplierDocumentsDto } from './dto/business-partner-portal-update-supplier-documents.dto.js';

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
import { BusinessPartnerPortalCreateSupplierDocumentTenantController } from './controllers/business-partner-portal-create-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalCreateSupplierDocumentController } from './controllers/business-partner-portal-create-supplier-document.controller.js';
import { BusinessPartnerPortalDeleteByIdSupplierDocumentTenantController } from './controllers/business-partner-portal-delete-by-id-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdController } from './controllers/business-partner-portal-delete-supplier-document-by-id.controller.js';
import { BusinessPartnerPortalFindByIdSupplierDocumentTenantController } from './controllers/business-partner-portal-find-by-id-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdController } from './controllers/business-partner-portal-find-supplier-document-by-id.controller.js';
import { BusinessPartnerPortalFindSupplierDocumentController } from './controllers/business-partner-portal-find-supplier-document.controller.js';
import { BusinessPartnerPortalGetSupplierDocumentsController } from './controllers/business-partner-portal-get-supplier-documents.controller.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantController } from './controllers/business-partner-portal-paginate-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalPaginateSupplierDocumentsController } from './controllers/business-partner-portal-paginate-supplier-documents.controller.js';
import { BusinessPartnerPortalRecoverSupplierDocumentController } from './controllers/business-partner-portal-recover-supplier-document.controller.js';
import { BusinessPartnerPortalRejectSupplierDocumentController } from './controllers/business-partner-portal-reject-supplier-document.controller.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdController } from './controllers/business-partner-portal-update-supplier-document-by-id.controller.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantController } from './controllers/business-partner-portal-upload-files-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentController } from './controllers/business-partner-portal-upload-files-supplier-document.controller.js';
import { BusinessPartnerPortalValidateSupplierDocumentController } from './controllers/business-partner-portal-validate-supplier-document.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-create-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalCreateSupplierDocumentResolver } from './resolvers/business-partner-portal-create-supplier-document.resolver.js';
import { BusinessPartnerPortalDeleteByIdSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-delete-by-id-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalDeleteSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-delete-supplier-document-by-id.resolver.js';
import { BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-find-by-id-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-find-supplier-document-by-id.resolver.js';
import { BusinessPartnerPortalFindSupplierDocumentResolver } from './resolvers/business-partner-portal-find-supplier-document.resolver.js';
import { BusinessPartnerPortalGetSupplierDocumentsResolver } from './resolvers/business-partner-portal-get-supplier-documents.resolver.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-paginate-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalPaginateSupplierDocumentsResolver } from './resolvers/business-partner-portal-paginate-supplier-documents.resolver.js';
import { BusinessPartnerPortalRecoverSupplierDocumentResolver } from './resolvers/business-partner-portal-recover-supplier-document.resolver.js';
import { BusinessPartnerPortalRejectSupplierDocumentResolver } from './resolvers/business-partner-portal-reject-supplier-document.resolver.js';
import { BusinessPartnerPortalUpdateSupplierDocumentByIdResolver } from './resolvers/business-partner-portal-update-supplier-document-by-id.resolver.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver } from './resolvers/business-partner-portal-upload-files-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentResolver } from './resolvers/business-partner-portal-upload-files-supplier-document.resolver.js';
import { BusinessPartnerPortalValidateSupplierDocumentResolver } from './resolvers/business-partner-portal-validate-supplier-document.resolver.js';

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
