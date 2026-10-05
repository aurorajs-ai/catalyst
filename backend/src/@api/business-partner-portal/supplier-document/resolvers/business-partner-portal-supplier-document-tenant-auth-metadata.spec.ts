/**
 * The tenant endpoints of supplier-document authorize with their own portal permissions, never with
 * the admin `businessPartnerPortal.supplierDocument.*` set. `AuthorizationPermissionsGuard` reads the
 * `permissions` metadata from the CLASS (see `queue-manager.resolver.auth-metadata.spec.ts`), so this
 * spec loads the REAL `@Auth` and fails if a tenant transport reverts to an admin permission.
 */
import 'reflect-metadata';

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantController } from '@api/business-partner-portal/supplier-document/controllers/business-partner-portal-find-by-id-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantController } from '@api/business-partner-portal/supplier-document/controllers/business-partner-portal-paginate-supplier-document-tenant.controller.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantController } from '@api/business-partner-portal/supplier-document/controllers/business-partner-portal-upload-files-supplier-document-tenant.controller.js';
import { permissions } from '@app/business-partner-portal/business-partner-portal.seed.js';

import { BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver } from './business-partner-portal-find-by-id-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalPaginateSupplierDocumentTenantResolver } from './business-partner-portal-paginate-supplier-document-tenant.resolver.js';
import { BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver } from './business-partner-portal-upload-files-supplier-document-tenant.resolver.js';

const TENANT_GET = 'businessPartnerPortal.tenantSupplierDocument.get';
const TENANT_CREATE = 'businessPartnerPortal.tenantSupplierDocument.create';

describe('supplier-document tenant endpoints — @Auth permission metadata', () => {
  it.each([
    [
      'tenant/upload-files resolver',
      BusinessPartnerPortalUploadFilesSupplierDocumentTenantResolver,
      TENANT_CREATE,
    ],
    [
      'tenant/upload-files controller',
      BusinessPartnerPortalUploadFilesSupplierDocumentTenantController,
      TENANT_CREATE,
    ],
    [
      'tenant/paginate resolver',
      BusinessPartnerPortalPaginateSupplierDocumentTenantResolver,
      TENANT_GET,
    ],
    [
      'tenant/paginate controller',
      BusinessPartnerPortalPaginateSupplierDocumentTenantController,
      TENANT_GET,
    ],
    [
      'tenant/find-by-id resolver',
      BusinessPartnerPortalFindByIdSupplierDocumentTenantResolver,
      TENANT_GET,
    ],
    [
      'tenant/find-by-id controller',
      BusinessPartnerPortalFindByIdSupplierDocumentTenantController,
      TENANT_GET,
    ],
  ])('%s requires exactly %s at class level', (_name, target, permission) => {
    expect(Reflect.getMetadata('permissions', target)).toEqual([permission]);
  });

  it('the permissions the tenant endpoints require are seeded', () => {
    const seeded = permissions.map((permission) => permission.name);

    expect(seeded).toContain(TENANT_GET);
    expect(seeded).toContain(TENANT_CREATE);
  });
});
