/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/partner-contact.module.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreatePartnerContactDto } from './dto/business-partner-portal-create-partner-contact.dto.js';
export { BusinessPartnerPortalPartnerContactDto } from './dto/business-partner-portal-partner-contact.dto.js';
export { BusinessPartnerPortalUpdatePartnerContactByIdDto } from './dto/business-partner-portal-update-partner-contact-by-id.dto.js';
export { BusinessPartnerPortalUpdatePartnerContactsDto } from './dto/business-partner-portal-update-partner-contacts.dto.js';

// 2 - export controllers
export {
  BusinessPartnerPortalCreatePartnerContactController,
  BusinessPartnerPortalDeletePartnerContactByIdController,
  BusinessPartnerPortalFindPartnerContactByIdController,
  BusinessPartnerPortalFindPartnerContactController,
  BusinessPartnerPortalGetPartnerContactsController,
  BusinessPartnerPortalPaginatePartnerContactsController,
  BusinessPartnerPortalUpdatePartnerContactByIdController,
  BusinessPartnerPortalUpdatePartnerContactsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreatePartnerContactResolver,
  BusinessPartnerPortalDeletePartnerContactByIdResolver,
  BusinessPartnerPortalFindPartnerContactByIdResolver,
  BusinessPartnerPortalFindPartnerContactResolver,
  BusinessPartnerPortalGetPartnerContactsResolver,
  BusinessPartnerPortalPaginatePartnerContactsResolver,
  BusinessPartnerPortalUpdatePartnerContactByIdResolver,
  BusinessPartnerPortalUpdatePartnerContactsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreatePartnerContactController } from './controllers/business-partner-portal-create-partner-contact.controller.js';
import { BusinessPartnerPortalDeletePartnerContactByIdController } from './controllers/business-partner-portal-delete-partner-contact-by-id.controller.js';
import { BusinessPartnerPortalFindPartnerContactByIdController } from './controllers/business-partner-portal-find-partner-contact-by-id.controller.js';
import { BusinessPartnerPortalFindPartnerContactController } from './controllers/business-partner-portal-find-partner-contact.controller.js';
import { BusinessPartnerPortalGetPartnerContactsController } from './controllers/business-partner-portal-get-partner-contacts.controller.js';
import { BusinessPartnerPortalPaginatePartnerContactsController } from './controllers/business-partner-portal-paginate-partner-contacts.controller.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdController } from './controllers/business-partner-portal-update-partner-contact-by-id.controller.js';
import { BusinessPartnerPortalUpdatePartnerContactsController } from './controllers/business-partner-portal-update-partner-contacts.controller.js';

// 5 - import resolvers
import { BusinessPartnerPortalCreatePartnerContactResolver } from './resolvers/business-partner-portal-create-partner-contact.resolver.js';
import { BusinessPartnerPortalDeletePartnerContactByIdResolver } from './resolvers/business-partner-portal-delete-partner-contact-by-id.resolver.js';
import { BusinessPartnerPortalFindPartnerContactByIdResolver } from './resolvers/business-partner-portal-find-partner-contact-by-id.resolver.js';
import { BusinessPartnerPortalFindPartnerContactResolver } from './resolvers/business-partner-portal-find-partner-contact.resolver.js';
import { BusinessPartnerPortalGetPartnerContactsResolver } from './resolvers/business-partner-portal-get-partner-contacts.resolver.js';
import { BusinessPartnerPortalPaginatePartnerContactsResolver } from './resolvers/business-partner-portal-paginate-partner-contacts.resolver.js';
import { BusinessPartnerPortalUpdatePartnerContactByIdResolver } from './resolvers/business-partner-portal-update-partner-contact-by-id.resolver.js';
import { BusinessPartnerPortalUpdatePartnerContactsResolver } from './resolvers/business-partner-portal-update-partner-contacts.resolver.js';

export const BusinessPartnerPortalPartnerContactApiControllers = [
  BusinessPartnerPortalCreatePartnerContactController,
  BusinessPartnerPortalPaginatePartnerContactsController,
  BusinessPartnerPortalGetPartnerContactsController,
  BusinessPartnerPortalFindPartnerContactByIdController,
  BusinessPartnerPortalFindPartnerContactController,
  BusinessPartnerPortalUpdatePartnerContactByIdController,
  BusinessPartnerPortalUpdatePartnerContactsController,
  BusinessPartnerPortalDeletePartnerContactByIdController,
];

export const BusinessPartnerPortalPartnerContactApiResolvers = [
  BusinessPartnerPortalCreatePartnerContactResolver,
  BusinessPartnerPortalPaginatePartnerContactsResolver,
  BusinessPartnerPortalGetPartnerContactsResolver,
  BusinessPartnerPortalFindPartnerContactByIdResolver,
  BusinessPartnerPortalFindPartnerContactResolver,
  BusinessPartnerPortalUpdatePartnerContactByIdResolver,
  BusinessPartnerPortalUpdatePartnerContactsResolver,
  BusinessPartnerPortalDeletePartnerContactByIdResolver,
];
