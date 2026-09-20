/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleCredentialRepository } from './infrastructure/drizzle/o-auth-drizzle-credential.repository.js';
export { oAuthCredentialTable } from './infrastructure/drizzle/o-auth-drizzle-credential.schema.js';

// 3 - import services
import { OAuthCreateCredentialService } from './application/create/o-auth-create-credential.service.js';
import { OAuthFindCredentialByIdService } from './application/find/o-auth-find-credential-by-id.service.js';
import { OAuthFindCredentialService } from './application/find/o-auth-find-credential.service.js';
import { OAuthGetCredentialsService } from './application/get/o-auth-get-credentials.service.js';
import { OAuthPaginateCredentialsService } from './application/paginate/o-auth-paginate-credentials.service.js';

// 4 - import handlers
import { OAuthFindCredentialByIdHandler } from './application/find/o-auth-find-credential-by-id.handler.js';
import { OAuthFindCredentialHandler } from './application/find/o-auth-find-credential.handler.js';
import { OAuthGetCredentialsHandler } from './application/get/o-auth-get-credentials.handler.js';
import { OAuthPaginateCredentialsHandler } from './application/paginate/o-auth-paginate-credentials.handler.js';

// 5 - export services
export {
  OAuthCreateCredentialService,
  OAuthFindCredentialByIdService,
  OAuthFindCredentialService,
  OAuthGetCredentialsService,
  OAuthPaginateCredentialsService,
};

// 6 - export handlers
export {
  OAuthFindCredentialByIdHandler,
  OAuthFindCredentialHandler,
  OAuthGetCredentialsHandler,
  OAuthPaginateCredentialsHandler,
};

export const OAuthCredentialHandlers = [
  OAuthPaginateCredentialsHandler,
  OAuthGetCredentialsHandler,
  OAuthFindCredentialByIdHandler,
  OAuthFindCredentialHandler,
];

export const OAuthCredentialServices = [
  OAuthCreateCredentialService,
  OAuthPaginateCredentialsService,
  OAuthGetCredentialsService,
  OAuthFindCredentialService,
  OAuthFindCredentialByIdService,
];
