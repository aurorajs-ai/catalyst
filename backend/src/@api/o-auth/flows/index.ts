/**
 * Hand-maintained — OAuth2 protocol flows API surface (transports only).
 */

// 1 - export controllers
export {
  OAuthAuthorizeController,
  OAuthBrowserImpersonationController,
  OAuthBrowserSessionController,
  OAuthConfirmTwoFactorEnrollmentController,
  OAuthCreateTokenController,
  OAuthGetAuthorizationServerMetadataController,
  OAuthGetJwksController,
  OAuthLogoutController,
  OAuthRevokeTokenController,
  OAuthSignInController,
  OAuthSignInTwoFactorController,
  OAuthStartTwoFactorEnrollmentController,
};

// 2 - export resolvers
export { OAuthCreateImpersonateTokenResolver };

// 3 - import controllers
import { OAuthAuthorizeController } from './controllers/o-auth-authorize.controller.js';
import { OAuthBrowserImpersonationController } from './controllers/o-auth-browser-impersonation.controller.js';
import { OAuthBrowserSessionController } from './controllers/o-auth-browser-session.controller.js';
import { OAuthConfirmTwoFactorEnrollmentController } from './controllers/o-auth-confirm-two-factor-enrollment.controller.js';
import { OAuthCreateTokenController } from './controllers/o-auth-create-token.controller.js';
import { OAuthGetAuthorizationServerMetadataController } from './controllers/o-auth-get-authorization-server-metadata.controller.js';
import { OAuthGetJwksController } from './controllers/o-auth-get-jwks.controller.js';
import { OAuthLogoutController } from './controllers/o-auth-logout.controller.js';
import { OAuthRevokeTokenController } from './controllers/o-auth-revoke-token.controller.js';
import { OAuthSignInTwoFactorController } from './controllers/o-auth-sign-in-two-factor.controller.js';
import { OAuthSignInController } from './controllers/o-auth-sign-in.controller.js';
import { OAuthStartTwoFactorEnrollmentController } from './controllers/o-auth-start-two-factor-enrollment.controller.js';

// 4 - import resolvers
import { OAuthCreateImpersonateTokenResolver } from './resolvers/o-auth-create-impersonate-token.resolver.js';

export const OAuthFlowsApiControllers = [
  OAuthAuthorizeController,
  OAuthBrowserImpersonationController,
  OAuthBrowserSessionController,
  OAuthConfirmTwoFactorEnrollmentController,
  OAuthCreateTokenController,
  OAuthGetAuthorizationServerMetadataController,
  OAuthGetJwksController,
  OAuthLogoutController,
  OAuthRevokeTokenController,
  OAuthSignInController,
  OAuthSignInTwoFactorController,
  OAuthStartTwoFactorEnrollmentController,
];

export const OAuthFlowsApiResolvers = [OAuthCreateImpersonateTokenResolver];
