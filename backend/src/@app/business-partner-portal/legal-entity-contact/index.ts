/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { BusinessPartnerPortalDrizzleLegalEntityContactRepository } from './infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.repository.js';
export { businessPartnerPortalLegalEntityContactTable } from './infrastructure/drizzle/business-partner-portal-drizzle-legal-entity-contact.schema.js';

// 3 - import services
import { BusinessPartnerPortalCreateLegalEntityContactService } from './application/create/business-partner-portal-create-legal-entity-contact.service.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdService } from './application/delete/business-partner-portal-delete-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdService } from './application/find/business-partner-portal-find-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalFindLegalEntityContactService } from './application/find/business-partner-portal-find-legal-entity-contact.service.js';
import { BusinessPartnerPortalGetLegalEntityContactsService } from './application/get/business-partner-portal-get-legal-entity-contacts.service.js';
import { BusinessPartnerPortalPaginateLegalEntityContactsService } from './application/paginate/business-partner-portal-paginate-legal-entity-contacts.service.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdService } from './application/update/business-partner-portal-update-legal-entity-contact-by-id.service.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsService } from './application/update/business-partner-portal-update-legal-entity-contacts.service.js';

// 4 - import handlers
import { BusinessPartnerPortalCreateLegalEntityContactHandler } from './application/create/business-partner-portal-create-legal-entity-contact.handler.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdHandler } from './application/delete/business-partner-portal-delete-legal-entity-contact-by-id.handler.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdHandler } from './application/find/business-partner-portal-find-legal-entity-contact-by-id.handler.js';
import { BusinessPartnerPortalFindLegalEntityContactHandler } from './application/find/business-partner-portal-find-legal-entity-contact.handler.js';
import { BusinessPartnerPortalGetLegalEntityContactsHandler } from './application/get/business-partner-portal-get-legal-entity-contacts.handler.js';
import { BusinessPartnerPortalPaginateLegalEntityContactsHandler } from './application/paginate/business-partner-portal-paginate-legal-entity-contacts.handler.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdHandler } from './application/update/business-partner-portal-update-legal-entity-contact-by-id.handler.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsHandler } from './application/update/business-partner-portal-update-legal-entity-contacts.handler.js';

// 5 - export services
export {
  BusinessPartnerPortalCreateLegalEntityContactService,
  BusinessPartnerPortalDeleteLegalEntityContactByIdService,
  BusinessPartnerPortalFindLegalEntityContactByIdService,
  BusinessPartnerPortalFindLegalEntityContactService,
  BusinessPartnerPortalGetLegalEntityContactsService,
  BusinessPartnerPortalPaginateLegalEntityContactsService,
  BusinessPartnerPortalUpdateLegalEntityContactByIdService,
  BusinessPartnerPortalUpdateLegalEntityContactsService,
};

// 6 - export handlers
export {
  BusinessPartnerPortalCreateLegalEntityContactHandler,
  BusinessPartnerPortalDeleteLegalEntityContactByIdHandler,
  BusinessPartnerPortalFindLegalEntityContactByIdHandler,
  BusinessPartnerPortalFindLegalEntityContactHandler,
  BusinessPartnerPortalGetLegalEntityContactsHandler,
  BusinessPartnerPortalPaginateLegalEntityContactsHandler,
  BusinessPartnerPortalUpdateLegalEntityContactByIdHandler,
  BusinessPartnerPortalUpdateLegalEntityContactsHandler,
};

export const BusinessPartnerPortalLegalEntityContactHandlers = [
  BusinessPartnerPortalCreateLegalEntityContactHandler,
  BusinessPartnerPortalPaginateLegalEntityContactsHandler,
  BusinessPartnerPortalGetLegalEntityContactsHandler,
  BusinessPartnerPortalFindLegalEntityContactByIdHandler,
  BusinessPartnerPortalFindLegalEntityContactHandler,
  BusinessPartnerPortalUpdateLegalEntityContactByIdHandler,
  BusinessPartnerPortalUpdateLegalEntityContactsHandler,
  BusinessPartnerPortalDeleteLegalEntityContactByIdHandler,
];

export const BusinessPartnerPortalLegalEntityContactServices = [
  BusinessPartnerPortalCreateLegalEntityContactService,
  BusinessPartnerPortalPaginateLegalEntityContactsService,
  BusinessPartnerPortalGetLegalEntityContactsService,
  BusinessPartnerPortalFindLegalEntityContactService,
  BusinessPartnerPortalFindLegalEntityContactByIdService,
  BusinessPartnerPortalUpdateLegalEntityContactByIdService,
  BusinessPartnerPortalUpdateLegalEntityContactsService,
  BusinessPartnerPortalDeleteLegalEntityContactByIdService,
];
