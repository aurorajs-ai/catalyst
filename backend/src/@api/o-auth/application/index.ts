/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/application.aurora.yaml
 */
// 1 - export DTOs
export { OAuthApplicationDto } from './dto/o-auth-application.dto.js';
export { OAuthCreateApplicationDto } from './dto/o-auth-create-application.dto.js';
export { OAuthUpdateApplicationByIdDto } from './dto/o-auth-update-application-by-id.dto.js';
export { OAuthUpdateApplicationsDto } from './dto/o-auth-update-applications.dto.js';

// 2 - export controllers
export {
  OAuthCreateApplicationController,
  OAuthDeleteApplicationByIdController,
  OAuthFindApplicationByIdController,
  OAuthFindApplicationController,
  OAuthGetApplicationsController,
  OAuthPaginateApplicationsController,
  OAuthUpdateApplicationByIdController,
};

// 3 - export resolvers
export {
  OAuthCreateApplicationResolver,
  OAuthDeleteApplicationByIdResolver,
  OAuthFindApplicationByIdResolver,
  OAuthFindApplicationResolver,
  OAuthGetApplicationsResolver,
  OAuthPaginateApplicationsResolver,
  OAuthUpdateApplicationByIdResolver,
};

// 4 - import controllers
import { OAuthCreateApplicationController } from './controllers/o-auth-create-application.controller.js';
import { OAuthDeleteApplicationByIdController } from './controllers/o-auth-delete-application-by-id.controller.js';
import { OAuthFindApplicationByIdController } from './controllers/o-auth-find-application-by-id.controller.js';
import { OAuthFindApplicationController } from './controllers/o-auth-find-application.controller.js';
import { OAuthGetApplicationsController } from './controllers/o-auth-get-applications.controller.js';
import { OAuthPaginateApplicationsController } from './controllers/o-auth-paginate-applications.controller.js';
import { OAuthUpdateApplicationByIdController } from './controllers/o-auth-update-application-by-id.controller.js';

// 5 - import resolvers
import { OAuthCreateApplicationResolver } from './resolvers/o-auth-create-application.resolver.js';
import { OAuthDeleteApplicationByIdResolver } from './resolvers/o-auth-delete-application-by-id.resolver.js';
import { OAuthFindApplicationByIdResolver } from './resolvers/o-auth-find-application-by-id.resolver.js';
import { OAuthFindApplicationResolver } from './resolvers/o-auth-find-application.resolver.js';
import { OAuthGetApplicationsResolver } from './resolvers/o-auth-get-applications.resolver.js';
import { OAuthPaginateApplicationsResolver } from './resolvers/o-auth-paginate-applications.resolver.js';
import { OAuthUpdateApplicationByIdResolver } from './resolvers/o-auth-update-application-by-id.resolver.js';

export const OAuthApplicationApiControllers = [
  OAuthCreateApplicationController,
  OAuthPaginateApplicationsController,
  OAuthGetApplicationsController,
  OAuthFindApplicationByIdController,
  OAuthFindApplicationController,
  OAuthUpdateApplicationByIdController,
  OAuthDeleteApplicationByIdController,
];

export const OAuthApplicationApiResolvers = [
  OAuthCreateApplicationResolver,
  OAuthPaginateApplicationsResolver,
  OAuthGetApplicationsResolver,
  OAuthFindApplicationByIdResolver,
  OAuthFindApplicationResolver,
  OAuthUpdateApplicationByIdResolver,
  OAuthDeleteApplicationByIdResolver,
];
