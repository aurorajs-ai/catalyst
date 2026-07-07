/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/partner-contact.aurora.yaml
 */
// 1 - export DTOs
export { BusinessPartnerPortalCreatePartnerContactDto } from './dto/business-partner-portal-create-partner-contact.dto';
export { BusinessPartnerPortalPartnerContactDto } from './dto/business-partner-portal-partner-contact.dto';
export { BusinessPartnerPortalUpdatePartnerContactByIdDto } from './dto/business-partner-portal-update-partner-contact-by-id.dto';
export { BusinessPartnerPortalUpdatePartnerContactsDto } from './dto/business-partner-portal-update-partner-contacts.dto';

// 2 - export controllers
export {
  BusinessPartnerPortalCreatePartnerContactController,
  BusinessPartnerPortalCreatePartnerContactTenantController,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantController,
  BusinessPartnerPortalDeletePartnerContactByIdController,
  BusinessPartnerPortalFindByIdPartnerContactTenantController,
  BusinessPartnerPortalFindPartnerContactByIdController,
  BusinessPartnerPortalFindPartnerContactController,
  BusinessPartnerPortalGetPartnerContactsController,
  BusinessPartnerPortalPaginatePartnerContactsController,
  BusinessPartnerPortalPaginatePartnerContactTenantController,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantController,
  BusinessPartnerPortalUpdatePartnerContactByIdController,
  BusinessPartnerPortalUpdatePartnerContactsController,
};

// 3 - export resolvers
export {
  BusinessPartnerPortalCreatePartnerContactResolver,
  BusinessPartnerPortalCreatePartnerContactTenantResolver,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantResolver,
  BusinessPartnerPortalDeletePartnerContactByIdResolver,
  BusinessPartnerPortalFindByIdPartnerContactTenantResolver,
  BusinessPartnerPortalFindPartnerContactByIdResolver,
  BusinessPartnerPortalFindPartnerContactResolver,
  BusinessPartnerPortalGetPartnerContactsResolver,
  BusinessPartnerPortalPaginatePartnerContactsResolver,
  BusinessPartnerPortalPaginatePartnerContactTenantResolver,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantResolver,
  BusinessPartnerPortalUpdatePartnerContactByIdResolver,
  BusinessPartnerPortalUpdatePartnerContactsResolver,
};

// 4 - import controllers
import { BusinessPartnerPortalCreatePartnerContactTenantController } from './controllers/business-partner-portal-create-partner-contact-tenant.controller';
import { BusinessPartnerPortalCreatePartnerContactController } from './controllers/business-partner-portal-create-partner-contact.controller';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantController } from './controllers/business-partner-portal-delete-by-id-partner-contact-tenant.controller';
import { BusinessPartnerPortalDeletePartnerContactByIdController } from './controllers/business-partner-portal-delete-partner-contact-by-id.controller';
import { BusinessPartnerPortalFindByIdPartnerContactTenantController } from './controllers/business-partner-portal-find-by-id-partner-contact-tenant.controller';
import { BusinessPartnerPortalFindPartnerContactByIdController } from './controllers/business-partner-portal-find-partner-contact-by-id.controller';
import { BusinessPartnerPortalFindPartnerContactController } from './controllers/business-partner-portal-find-partner-contact.controller';
import { BusinessPartnerPortalGetPartnerContactsController } from './controllers/business-partner-portal-get-partner-contacts.controller';
import { BusinessPartnerPortalPaginatePartnerContactTenantController } from './controllers/business-partner-portal-paginate-partner-contact-tenant.controller';
import { BusinessPartnerPortalPaginatePartnerContactsController } from './controllers/business-partner-portal-paginate-partner-contacts.controller';
import { BusinessPartnerPortalUpdateByIdPartnerContactTenantController } from './controllers/business-partner-portal-update-by-id-partner-contact-tenant.controller';
import { BusinessPartnerPortalUpdatePartnerContactByIdController } from './controllers/business-partner-portal-update-partner-contact-by-id.controller';
import { BusinessPartnerPortalUpdatePartnerContactsController } from './controllers/business-partner-portal-update-partner-contacts.controller';

// 5 - import resolvers
import { BusinessPartnerPortalCreatePartnerContactTenantResolver } from './resolvers/business-partner-portal-create-partner-contact-tenant.resolver';
import { BusinessPartnerPortalCreatePartnerContactResolver } from './resolvers/business-partner-portal-create-partner-contact.resolver';
import { BusinessPartnerPortalDeleteByIdPartnerContactTenantResolver } from './resolvers/business-partner-portal-delete-by-id-partner-contact-tenant.resolver';
import { BusinessPartnerPortalDeletePartnerContactByIdResolver } from './resolvers/business-partner-portal-delete-partner-contact-by-id.resolver';
import { BusinessPartnerPortalFindByIdPartnerContactTenantResolver } from './resolvers/business-partner-portal-find-by-id-partner-contact-tenant.resolver';
import { BusinessPartnerPortalFindPartnerContactByIdResolver } from './resolvers/business-partner-portal-find-partner-contact-by-id.resolver';
import { BusinessPartnerPortalFindPartnerContactResolver } from './resolvers/business-partner-portal-find-partner-contact.resolver';
import { BusinessPartnerPortalGetPartnerContactsResolver } from './resolvers/business-partner-portal-get-partner-contacts.resolver';
import { BusinessPartnerPortalPaginatePartnerContactTenantResolver } from './resolvers/business-partner-portal-paginate-partner-contact-tenant.resolver';
import { BusinessPartnerPortalPaginatePartnerContactsResolver } from './resolvers/business-partner-portal-paginate-partner-contacts.resolver';
import { BusinessPartnerPortalUpdateByIdPartnerContactTenantResolver } from './resolvers/business-partner-portal-update-by-id-partner-contact-tenant.resolver';
import { BusinessPartnerPortalUpdatePartnerContactByIdResolver } from './resolvers/business-partner-portal-update-partner-contact-by-id.resolver';
import { BusinessPartnerPortalUpdatePartnerContactsResolver } from './resolvers/business-partner-portal-update-partner-contacts.resolver';

export const BusinessPartnerPortalPartnerContactApiControllers = [
  BusinessPartnerPortalCreatePartnerContactController,
  BusinessPartnerPortalPaginatePartnerContactsController,
  BusinessPartnerPortalGetPartnerContactsController,
  BusinessPartnerPortalFindPartnerContactByIdController,
  BusinessPartnerPortalFindPartnerContactController,
  BusinessPartnerPortalUpdatePartnerContactByIdController,
  BusinessPartnerPortalUpdatePartnerContactsController,
  BusinessPartnerPortalDeletePartnerContactByIdController,
  BusinessPartnerPortalPaginatePartnerContactTenantController,
  BusinessPartnerPortalFindByIdPartnerContactTenantController,
  BusinessPartnerPortalCreatePartnerContactTenantController,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantController,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantController,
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
  BusinessPartnerPortalPaginatePartnerContactTenantResolver,
  BusinessPartnerPortalFindByIdPartnerContactTenantResolver,
  BusinessPartnerPortalCreatePartnerContactTenantResolver,
  BusinessPartnerPortalUpdateByIdPartnerContactTenantResolver,
  BusinessPartnerPortalDeleteByIdPartnerContactTenantResolver,
];
