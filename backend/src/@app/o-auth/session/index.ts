/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/session.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleSessionRepository } from './infrastructure/drizzle/o-auth-drizzle-session.repository.js';
export { oAuthSessionTable } from './infrastructure/drizzle/o-auth-drizzle-session.schema.js';

// 3 - import services
import { OAuthCreateSessionService } from './application/create/o-auth-create-session.service.js';
import { OAuthFindSessionByIdService } from './application/find/o-auth-find-session-by-id.service.js';
import { OAuthFindSessionService } from './application/find/o-auth-find-session.service.js';
import { OAuthUpdateSessionByIdService } from './application/update/o-auth-update-session-by-id.service.js';

// 4 - import handlers
import { OAuthCreateSessionHandler } from './application/create/o-auth-create-session.handler.js';
import { OAuthFindSessionByIdHandler } from './application/find/o-auth-find-session-by-id.handler.js';
import { OAuthFindSessionHandler } from './application/find/o-auth-find-session.handler.js';
import { OAuthUpdateSessionByIdHandler } from './application/update/o-auth-update-session-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateSessionService,
  OAuthFindSessionByIdService,
  OAuthFindSessionService,
  OAuthUpdateSessionByIdService,
};

// 6 - export handlers
export {
  OAuthCreateSessionHandler,
  OAuthFindSessionByIdHandler,
  OAuthFindSessionHandler,
  OAuthUpdateSessionByIdHandler,
};

export const OAuthSessionHandlers = [
  OAuthCreateSessionHandler,
  OAuthFindSessionByIdHandler,
  OAuthFindSessionHandler,
  OAuthUpdateSessionByIdHandler,
];

export const OAuthSessionServices = [
  OAuthCreateSessionService,
  OAuthFindSessionService,
  OAuthFindSessionByIdService,
  OAuthUpdateSessionByIdService,
];
