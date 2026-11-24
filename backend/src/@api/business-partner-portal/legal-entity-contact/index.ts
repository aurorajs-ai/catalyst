/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/legal-entity-contact.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreateLegalEntityContactDto } from './dto/business-partner-portal-create-legal-entity-contact.dto.js';
export { BusinessPartnerPortalLegalEntityContactDto } from './dto/business-partner-portal-legal-entity-contact.dto.js';
export { BusinessPartnerPortalUpdateLegalEntityContactByIdDto } from './dto/business-partner-portal-update-legal-entity-contact-by-id.dto.js';
export { BusinessPartnerPortalUpdateLegalEntityContactsDto } from './dto/business-partner-portal-update-legal-entity-contacts.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreateLegalEntityContactController,
  BusinessPartnerPortalDeleteLegalEntityContactByIdController,
  BusinessPartnerPortalFindLegalEntityContactByIdController,
  BusinessPartnerPortalFindLegalEntityContactController,
  BusinessPartnerPortalGetLegalEntityContactsController,
  BusinessPartnerPortalPaginateLegalEntityContactsController,
  BusinessPartnerPortalUpdateLegalEntityContactByIdController,
  BusinessPartnerPortalUpdateLegalEntityContactsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreateLegalEntityContactResolver,
  BusinessPartnerPortalDeleteLegalEntityContactByIdResolver,
  BusinessPartnerPortalFindLegalEntityContactByIdResolver,
  BusinessPartnerPortalFindLegalEntityContactResolver,
  BusinessPartnerPortalGetLegalEntityContactsResolver,
  BusinessPartnerPortalPaginateLegalEntityContactsResolver,
  BusinessPartnerPortalUpdateLegalEntityContactByIdResolver,
  BusinessPartnerPortalUpdateLegalEntityContactsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreateLegalEntityContactController } from './controllers/business-partner-portal-create-legal-entity-contact.controller.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdController } from './controllers/business-partner-portal-delete-legal-entity-contact-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdController } from './controllers/business-partner-portal-find-legal-entity-contact-by-id.controller.js';
import { BusinessPartnerPortalFindLegalEntityContactController } from './controllers/business-partner-portal-find-legal-entity-contact.controller.js';
import { BusinessPartnerPortalGetLegalEntityContactsController } from './controllers/business-partner-portal-get-legal-entity-contacts.controller.js';
import { BusinessPartnerPortalPaginateLegalEntityContactsController } from './controllers/business-partner-portal-paginate-legal-entity-contacts.controller.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdController } from './controllers/business-partner-portal-update-legal-entity-contact-by-id.controller.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsController } from './controllers/business-partner-portal-update-legal-entity-contacts.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreateLegalEntityContactResolver } from './resolvers/business-partner-portal-create-legal-entity-contact.resolver.js';
import { BusinessPartnerPortalDeleteLegalEntityContactByIdResolver } from './resolvers/business-partner-portal-delete-legal-entity-contact-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityContactByIdResolver } from './resolvers/business-partner-portal-find-legal-entity-contact-by-id.resolver.js';
import { BusinessPartnerPortalFindLegalEntityContactResolver } from './resolvers/business-partner-portal-find-legal-entity-contact.resolver.js';
import { BusinessPartnerPortalGetLegalEntityContactsResolver } from './resolvers/business-partner-portal-get-legal-entity-contacts.resolver.js';
import { BusinessPartnerPortalPaginateLegalEntityContactsResolver } from './resolvers/business-partner-portal-paginate-legal-entity-contacts.resolver.js';
import { BusinessPartnerPortalUpdateLegalEntityContactByIdResolver } from './resolvers/business-partner-portal-update-legal-entity-contact-by-id.resolver.js';
import { BusinessPartnerPortalUpdateLegalEntityContactsResolver } from './resolvers/business-partner-portal-update-legal-entity-contacts.resolver.js';

export const BusinessPartnerPortalLegalEntityContactApiControllers = [
  BusinessPartnerPortalCreateLegalEntityContactController,
  BusinessPartnerPortalPaginateLegalEntityContactsController,
  BusinessPartnerPortalGetLegalEntityContactsController,
  BusinessPartnerPortalFindLegalEntityContactByIdController,
  BusinessPartnerPortalFindLegalEntityContactController,
  BusinessPartnerPortalUpdateLegalEntityContactByIdController,
  BusinessPartnerPortalUpdateLegalEntityContactsController,
  BusinessPartnerPortalDeleteLegalEntityContactByIdController,
];

export const BusinessPartnerPortalLegalEntityContactApiResolvers = [
  BusinessPartnerPortalCreateLegalEntityContactResolver,
  BusinessPartnerPortalPaginateLegalEntityContactsResolver,
  BusinessPartnerPortalGetLegalEntityContactsResolver,
  BusinessPartnerPortalFindLegalEntityContactByIdResolver,
  BusinessPartnerPortalFindLegalEntityContactResolver,
  BusinessPartnerPortalUpdateLegalEntityContactByIdResolver,
  BusinessPartnerPortalUpdateLegalEntityContactsResolver,
  BusinessPartnerPortalDeleteLegalEntityContactByIdResolver,
];
