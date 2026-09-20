/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzlePartnerContactRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.repository.js';
export { businessPartnerPortalPartnerContactTable } from './infrastructure/drizzle/business-partner-portal-drizzle-partner-contact.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreatePartnerContactService } from './application/create/business-partner-portal-create-partner-contact.service.js';
import { BusinessPartnerPortalDeletePartnerContactByIdService } from './application/delete/business-partner-portal-delete-partner-contact-by-id.service.js';
import { BusinessPartnerPortalFindPartnerContactByIdService } from './application/find/business-partner-portal-find-partner-contact-by-id.service.js';
import { BusinessPartnerPortalFindPartnerContactService } from './application/find/business-partner-portal-find-partner-contact.service.js';
import { BusinessPartnerPortalGetPartnerContactsService } from './application/get/business-partner-portal-get-partner-contacts.service.js';
import { BusinessPartnerPortalPaginatePartnerContactsService } from './application/paginate/business-partner-portal-paginate-partner-contacts.service.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdService } from './application/update/business-partner-portal-update-partner-contact-by-id.service.js';
import { BusinessPartnerPortalUpdatePartnerContactsService } from './application/update/business-partner-portal-update-partner-contacts.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreatePartnerContactTenantHandler } from './application/create/business-partner-portal-create-partner-contact-tenant.handler.js';
import { BusinessPartnerPortalCreatePartnerContactHandler } from './application/create/business-partner-portal-create-partner-contact.handler.js';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler } from './application/delete-by-id/business-partner-portal-delete-by-id-partner-contact-tenant.handler.js';
import { BusinessPartnerPortalDeletePartnerContactByIdHandler } from './application/delete/business-partner-portal-delete-partner-contact-by-id.handler.js';
import { BusinessPartnerPortalFindByIdPartnerContactTenantHandler } from './application/find-by-id/business-partner-portal-find-by-id-partner-contact-tenant.handler.js';
import { BusinessPartnerPortalFindPartnerContactByIdHandler } from './application/find/business-partner-portal-find-partner-contact-by-id.handler.js';
import { BusinessPartnerPortalFindPartnerContactHandler } from './application/find/business-partner-portal-find-partner-contact.handler.js';
import { BusinessPartnerPortalGetPartnerContactsHandler } from './application/get/business-partner-portal-get-partner-contacts.handler.js';
import { BusinessPartnerPortalPaginatePartnerContactTenantHandler } from './application/paginate/business-partner-portal-paginate-partner-contact-tenant.handler.js';
import { BusinessPartnerPortalPaginatePartnerContactsHandler } from './application/paginate/business-partner-portal-paginate-partner-contacts.handler.js';
import { BusinessPartnerPortalUpdateByIdPartnerContactTenantHandler } from './application/update-by-id/business-partner-portal-update-by-id-partner-contact-tenant.handler.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdHandler } from './application/update/business-partner-portal-update-partner-contact-by-id.handler.js';
import { BusinessPartnerPortalUpdatePartnerContactsHandler } from './application/update/business-partner-portal-update-partner-contacts.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreatePartnerContactService,
  BusinessPartnerPortalDeletePartnerContactByIdService,
  BusinessPartnerPortalFindPartnerContactByIdService,
  BusinessPartnerPortalFindPartnerContactService,
  BusinessPartnerPortalGetPartnerContactsService,
  BusinessPartnerPortalPaginatePartnerContactsService,
  BusinessPartnerPortalUpdatePartnerContactByIdService,
  BusinessPartnerPortalUpdatePartnerContactsService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreatePartnerContactHandler,
  BusinessPartnerPortalCreatePartnerContactTenantHandler,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler,
  BusinessPartnerPortalDeletePartnerContactByIdHandler,
  BusinessPartnerPortalFindByIdPartnerContactTenantHandler,
  BusinessPartnerPortalFindPartnerContactByIdHandler,
  BusinessPartnerPortalFindPartnerContactHandler,
  BusinessPartnerPortalGetPartnerContactsHandler,
  BusinessPartnerPortalPaginatePartnerContactsHandler,
  BusinessPartnerPortalPaginatePartnerContactTenantHandler,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantHandler,
  BusinessPartnerPortalUpdatePartnerContactByIdHandler,
  BusinessPartnerPortalUpdatePartnerContactsHandler,
};

export const BusinessPartnerPortalPartnerContactHandlers = [
  BusinessPartnerPortalCreatePartnerContactHandler,
  BusinessPartnerPortalPaginatePartnerContactsHandler,
  BusinessPartnerPortalGetPartnerContactsHandler,
  BusinessPartnerPortalFindPartnerContactByIdHandler,
  BusinessPartnerPortalFindPartnerContactHandler,
  BusinessPartnerPortalUpdatePartnerContactByIdHandler,
  BusinessPartnerPortalUpdatePartnerContactsHandler,
  BusinessPartnerPortalDeletePartnerContactByIdHandler,
  BusinessPartnerPortalPaginatePartnerContactTenantHandler,
  BusinessPartnerPortalFindByIdPartnerContactTenantHandler,
  BusinessPartnerPortalCreatePartnerContactTenantHandler,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantHandler,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantHandler,
];

export const BusinessPartnerPortalPartnerContactServices = [
  BusinessPartnerPortalCreatePartnerContactService,
  BusinessPartnerPortalPaginatePartnerContactsService,
  BusinessPartnerPortalGetPartnerContactsService,
  BusinessPartnerPortalFindPartnerContactService,
  BusinessPartnerPortalFindPartnerContactByIdService,
  BusinessPartnerPortalUpdatePartnerContactByIdService,
  BusinessPartnerPortalUpdatePartnerContactsService,
  BusinessPartnerPortalDeletePartnerContactByIdService,
];
