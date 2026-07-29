import {
  OAuthAccessTokenHandlers,
  OAuthAccessTokenServices,
  OAuthDrizzleAccessTokenRepository,
} from './access-token';
import {
  OAuthApplicationHandlers,
  OAuthApplicationServices,
  OAuthDrizzleApplicationRepository,
} from './application';
import {
  OAuthApplicationClientHandlers,
  OAuthApplicationClientServices,
  OAuthDrizzleApplicationClientRepository,
} from './application-client';
import {
  OAuthAuthorizationCodeHandlers,
  OAuthAuthorizationCodeServices,
  OAuthDrizzleAuthorizationCodeRepository,
} from './authorization-code';
import {
  OAuthClientHandlers,
  OAuthClientServices,
  OAuthDrizzleClientRepository,
} from './client';
import {
  OAuthCredentialHandlers,
  OAuthCredentialServices,
  OAuthDrizzleCredentialRepository,
} from './credential';
import {
  OAuthDrizzleRefreshTokenRepository,
  OAuthRefreshTokenHandlers,
  OAuthRefreshTokenServices,
} from './refresh-token';
import {
  OAuthDrizzleScopeRepository,
  OAuthScopeHandlers,
  OAuthScopeServices,
} from './scope';

/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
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
];
