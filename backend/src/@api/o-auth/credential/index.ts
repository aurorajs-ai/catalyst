/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
// 1 - export DTOs
export { OAuthCredentialDto } from './dto/o-auth-credential.dto.js';

// 2 - export controllers
export {
  OAuthFindCredentialByIdController,
  OAuthFindCredentialController,
  OAuthGetCredentialsController,
  OAuthPaginateCredentialsController,
};

// 3 - export resolvers
export {
  OAuthFindCredentialByIdResolver,
  OAuthFindCredentialResolver,
  OAuthGetCredentialsResolver,
  OAuthPaginateCredentialsResolver,
};

// 4 - import controllers
import { OAuthFindCredentialByIdController } from './controllers/o-auth-find-credential-by-id.controller.js';
import { OAuthFindCredentialController } from './controllers/o-auth-find-credential.controller.js';
import { OAuthGetCredentialsController } from './controllers/o-auth-get-credentials.controller.js';
import { OAuthPaginateCredentialsController } from './controllers/o-auth-paginate-credentials.controller.js';

// 5 - import resolvers
import { OAuthFindCredentialByIdResolver } from './resolvers/o-auth-find-credential-by-id.resolver.js';
import { OAuthFindCredentialResolver } from './resolvers/o-auth-find-credential.resolver.js';
import { OAuthGetCredentialsResolver } from './resolvers/o-auth-get-credentials.resolver.js';
import { OAuthPaginateCredentialsResolver } from './resolvers/o-auth-paginate-credentials.resolver.js';

export const OAuthCredentialApiControllers = [
  OAuthPaginateCredentialsController,
  OAuthGetCredentialsController,
  OAuthFindCredentialByIdController,
  OAuthFindCredentialController,
];

export const OAuthCredentialApiResolvers = [
  OAuthPaginateCredentialsResolver,
  OAuthGetCredentialsResolver,
  OAuthFindCredentialByIdResolver,
  OAuthFindCredentialResolver,
];
