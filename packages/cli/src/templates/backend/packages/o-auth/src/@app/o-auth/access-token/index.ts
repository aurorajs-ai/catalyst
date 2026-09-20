/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth/access-token.aurora.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleAccessTokenRepository } from './infrastructure/drizzle/o-auth-drizzle-access-token.repository.js';
export { oAuthAccessTokenTable } from './infrastructure/drizzle/o-auth-drizzle-access-token.schema.js';

// 3 - import services
import { OAuthCountAccessTokenService } from './application/count/o-auth-count-access-token.service.js';
import { OAuthCreateAccessTokenService } from './application/create/o-auth-create-access-token.service.js';
import { OAuthDeleteAccessTokenByIdService } from './application/delete/o-auth-delete-access-token-by-id.service.js';
import { OAuthFindAccessTokenByIdService } from './application/find/o-auth-find-access-token-by-id.service.js';
import { OAuthFindAccessTokenService } from './application/find/o-auth-find-access-token.service.js';
import { OAuthGetAccessTokensService } from './application/get/o-auth-get-access-tokens.service.js';
import { OAuthPaginateAccessTokensService } from './application/paginate/o-auth-paginate-access-tokens.service.js';

// 4 - import handlers
import { OAuthCountAccessTokenHandler } from './application/count/o-auth-count-access-token.handler.js';
import { OAuthCreateAccessTokenHandler } from './application/create/o-auth-create-access-token.handler.js';
import { OAuthDeleteAccessTokenByIdHandler } from './application/delete/o-auth-delete-access-token-by-id.handler.js';
import { OAuthFindAccessTokenByIdHandler } from './application/find/o-auth-find-access-token-by-id.handler.js';
import { OAuthFindAccessTokenHandler } from './application/find/o-auth-find-access-token.handler.js';
import { OAuthGetAccessTokensHandler } from './application/get/o-auth-get-access-tokens.handler.js';
import { OAuthPaginateAccessTokensHandler } from './application/paginate/o-auth-paginate-access-tokens.handler.js';

// 5 - export services
export {
  OAuthCountAccessTokenService,
  OAuthCreateAccessTokenService,
  OAuthDeleteAccessTokenByIdService,
  OAuthFindAccessTokenByIdService,
  OAuthFindAccessTokenService,
  OAuthGetAccessTokensService,
  OAuthPaginateAccessTokensService,
};

// 6 - export handlers
export {
  OAuthCountAccessTokenHandler,
  OAuthCreateAccessTokenHandler,
  OAuthDeleteAccessTokenByIdHandler,
  OAuthFindAccessTokenByIdHandler,
  OAuthFindAccessTokenHandler,
  OAuthGetAccessTokensHandler,
  OAuthPaginateAccessTokensHandler,
};

export const OAuthAccessTokenHandlers = [
  OAuthCreateAccessTokenHandler,
  OAuthPaginateAccessTokensHandler,
  OAuthCountAccessTokenHandler,
  OAuthGetAccessTokensHandler,
  OAuthFindAccessTokenByIdHandler,
  OAuthFindAccessTokenHandler,
  OAuthDeleteAccessTokenByIdHandler,
];

export const OAuthAccessTokenServices = [
  OAuthCreateAccessTokenService,
  OAuthPaginateAccessTokensService,
  OAuthGetAccessTokensService,
  OAuthFindAccessTokenService,
  OAuthFindAccessTokenByIdService,
  OAuthCountAccessTokenService,
  OAuthDeleteAccessTokenByIdService,
];
