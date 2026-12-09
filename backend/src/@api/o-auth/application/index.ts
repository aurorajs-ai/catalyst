/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/application.module.yaml
 */
// 1 - export DTOs
export { OAuthApplicationDto } from './dto/o-auth-application.dto.js';
export { OAuthUpdateApplicationByIdDto } from './dto/o-auth-update-application-by-id.dto.js';
export { OAuthUpdateApplicationsDto } from './dto/o-auth-update-applications.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthCreateApplicationResolver,
  OAuthDeleteApplicationByIdResolver,
  OAuthFindApplicationByIdResolver,
  OAuthGetApplicationsResolver,
  OAuthPaginateApplicationsResolver,
  OAuthUpdateApplicationByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthCreateApplicationResolver } from './resolvers/o-auth-create-application.resolver.js';
import { OAuthDeleteApplicationByIdResolver } from './resolvers/o-auth-delete-application-by-id.resolver.js';
import { OAuthFindApplicationByIdResolver } from './resolvers/o-auth-find-application-by-id.resolver.js';
import { OAuthGetApplicationsResolver } from './resolvers/o-auth-get-applications.resolver.js';
import { OAuthPaginateApplicationsResolver } from './resolvers/o-auth-paginate-applications.resolver.js';
import { OAuthUpdateApplicationByIdResolver } from './resolvers/o-auth-update-application-by-id.resolver.js';

export const OAuthApplicationApiControllers = [];

export const OAuthApplicationApiResolvers = [
  OAuthCreateApplicationResolver,
  OAuthPaginateApplicationsResolver,
  OAuthGetApplicationsResolver,
  OAuthFindApplicationByIdResolver,
  OAuthUpdateApplicationByIdResolver,
  OAuthDeleteApplicationByIdResolver,
];
