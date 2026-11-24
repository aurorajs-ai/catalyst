/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/client.module.yaml
 */
// 1 - export DTOs
export { OAuthClientDto } from './dto/o-auth-client.dto.js';
export { OAuthUpdateClientByIdDto } from './dto/o-auth-update-client-by-id.dto.js';
export { OAuthUpdateClientsDto } from './dto/o-auth-update-clients.dto.js';

// 2 - export controllers
export {};

// 3 - export resolvers
export {
  OAuthCreateClientResolver,
  OAuthDeleteClientByIdResolver,
  OAuthFindClientByIdResolver,
  OAuthGetClientsResolver,
  OAuthPaginateClientsResolver,
  OAuthUpdateClientByIdResolver,
};

// 4 - import controllers

// 5 - import resolvers
import { OAuthCreateClientResolver } from './resolvers/o-auth-create-client.resolver.js';
import { OAuthDeleteClientByIdResolver } from './resolvers/o-auth-delete-client-by-id.resolver.js';
import { OAuthFindClientByIdResolver } from './resolvers/o-auth-find-client-by-id.resolver.js';
import { OAuthGetClientsResolver } from './resolvers/o-auth-get-clients.resolver.js';
import { OAuthPaginateClientsResolver } from './resolvers/o-auth-paginate-clients.resolver.js';
import { OAuthUpdateClientByIdResolver } from './resolvers/o-auth-update-client-by-id.resolver.js';

export const OAuthClientApiControllers = [];

export const OAuthClientApiResolvers = [
  OAuthCreateClientResolver,
  OAuthPaginateClientsResolver,
  OAuthGetClientsResolver,
  OAuthFindClientByIdResolver,
  OAuthUpdateClientByIdResolver,
  OAuthDeleteClientByIdResolver,
];
