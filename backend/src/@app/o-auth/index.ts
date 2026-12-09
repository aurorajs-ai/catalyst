import {
  OAuthAccessTokenHandlers,
  OAuthAccessTokenServices,
  OAuthDrizzleAccessTokenRepository,
} from './access-token/index.js';
import {
  OAuthApplicationClientHandlers,
  OAuthApplicationClientServices,
  OAuthDrizzleApplicationClientRepository,
} from './application-client/index.js';
import {
  OAuthApplicationHandlers,
  OAuthApplicationServices,
  OAuthDrizzleApplicationRepository,
} from './application/index.js';
import {
  OAuthAuthorizationCodeHandlers,
  OAuthAuthorizationCodeServices,
  OAuthDrizzleAuthorizationCodeRepository,
} from './authorization-code/index.js';
import {
  OAuthClientHandlers,
  OAuthClientServices,
  OAuthDrizzleClientRepository,
} from './client/index.js';
import {
  OAuthCredentialHandlers,
  OAuthCredentialServices,
  OAuthDrizzleCredentialRepository,
} from './credential/index.js';
import {
  OAuthDrizzleRefreshTokenRepository,
  OAuthRefreshTokenHandlers,
  OAuthRefreshTokenServices,
} from './refresh-token/index.js';
import {
  OAuthDrizzleScopeRepository,
  OAuthScopeHandlers,
  OAuthScopeServices,
} from './scope/index.js';
import {
  OAuthDrizzleSessionRepository,
  OAuthSessionHandlers,
  OAuthSessionServices,
} from './session/index.js';

/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
export const OAuthHandlers = [
  ...OAuthClientHandlers,
  ...OAuthApplicationClientHandlers,
  ...OAuthApplicationHandlers,
  ...OAuthAccessTokenHandlers,
  ...OAuthRefreshTokenHandlers,
  ...OAuthAuthorizationCodeHandlers,
  ...OAuthScopeHandlers,
  ...OAuthCredentialHandlers,
  ...OAuthSessionHandlers,
];
export const OAuthServices = [
  ...OAuthClientServices,
  ...OAuthApplicationClientServices,
  ...OAuthApplicationServices,
  ...OAuthAccessTokenServices,
  ...OAuthRefreshTokenServices,
  ...OAuthAuthorizationCodeServices,
  ...OAuthScopeServices,
  ...OAuthCredentialServices,
  ...OAuthSessionServices,
];
export const OAuthRepositories = [
  OAuthDrizzleAccessTokenRepository,
  OAuthDrizzleApplicationRepository,
  OAuthDrizzleApplicationClientRepository,
  OAuthDrizzleAuthorizationCodeRepository,
  OAuthDrizzleClientRepository,
  OAuthDrizzleCredentialRepository,
  OAuthDrizzleRefreshTokenRepository,
  OAuthDrizzleScopeRepository,
  OAuthDrizzleSessionRepository,
];
