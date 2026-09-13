/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/credential.aurora.yaml
 */
// 1 - export domain
export * from './domain';

// 2 - export infrastructure
export { OAuthDrizzleCredentialRepository } from './infrastructure/drizzle/o-auth-drizzle-credential.repository';
export { oAuthCredentialTable } from './infrastructure/drizzle/o-auth-drizzle-credential.schema';

// 3 - import services
import { OAuthCreateCredentialService } from './application/create/o-auth-create-credential.service';
import { OAuthFindCredentialByIdService } from './application/find/o-auth-find-credential-by-id.service';
import { OAuthFindCredentialService } from './application/find/o-auth-find-credential.service';
import { OAuthGetCredentialsService } from './application/get/o-auth-get-credentials.service';
import { OAuthPaginateCredentialsService } from './application/paginate/o-auth-paginate-credentials.service';

// 4 - import handlers
import { OAuthFindCredentialByIdHandler } from './application/find/o-auth-find-credential-by-id.handler';
import { OAuthFindCredentialHandler } from './application/find/o-auth-find-credential.handler';
import { OAuthGetCredentialsHandler } from './application/get/o-auth-get-credentials.handler';
import { OAuthPaginateCredentialsHandler } from './application/paginate/o-auth-paginate-credentials.handler';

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
