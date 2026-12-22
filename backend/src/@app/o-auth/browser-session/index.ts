/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth/browser-session.module.yaml
 */
// 1 - export domain
export * from './domain/index.js';

// 2 - export infrastructure
export { OAuthDrizzleBrowserSessionRepository } from './infrastructure/drizzle/o-auth-drizzle-browser-session.repository.js';
export { oAuthBrowserSessionTable } from './infrastructure/drizzle/o-auth-drizzle-browser-session.schema.js';

// 3 - import services
import { OAuthCreateBrowserSessionService } from './application/create/o-auth-create-browser-session.service.js';
import { OAuthFindBrowserSessionByIdService } from './application/find/o-auth-find-browser-session-by-id.service.js';
import { OAuthFindBrowserSessionService } from './application/find/o-auth-find-browser-session.service.js';
import { OAuthUpdateBrowserSessionByIdService } from './application/update/o-auth-update-browser-session-by-id.service.js';

// 4 - import handlers
import { OAuthCreateBrowserSessionHandler } from './application/create/o-auth-create-browser-session.handler.js';
import { OAuthFindBrowserSessionByIdHandler } from './application/find/o-auth-find-browser-session-by-id.handler.js';
import { OAuthFindBrowserSessionHandler } from './application/find/o-auth-find-browser-session.handler.js';
import { OAuthUpdateBrowserSessionByIdHandler } from './application/update/o-auth-update-browser-session-by-id.handler.js';

// 5 - export services
export {
  OAuthCreateBrowserSessionService,
  OAuthFindBrowserSessionByIdService,
  OAuthFindBrowserSessionService,
  OAuthUpdateBrowserSessionByIdService,
};

// 6 - export handlers
export {
  OAuthCreateBrowserSessionHandler,
  OAuthFindBrowserSessionByIdHandler,
  OAuthFindBrowserSessionHandler,
  OAuthUpdateBrowserSessionByIdHandler,
};

export const OAuthBrowserSessionHandlers = [
  OAuthCreateBrowserSessionHandler,
  OAuthFindBrowserSessionByIdHandler,
  OAuthFindBrowserSessionHandler,
  OAuthUpdateBrowserSessionByIdHandler,
];

export const OAuthBrowserSessionServices = [
  OAuthCreateBrowserSessionService,
  OAuthFindBrowserSessionService,
  OAuthFindBrowserSessionByIdService,
  OAuthUpdateBrowserSessionByIdService,
];
