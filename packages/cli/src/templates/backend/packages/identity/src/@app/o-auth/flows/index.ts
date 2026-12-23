/**
 * Hand-maintained — OAuth2 protocol flows barrel.
 */

// 1 - export domain
export * from './domain/index.js';

// 2 - export types
export type { OAuthBrowserSessionRefreshResult } from './application/browser-session/o-auth-browser-session-issuer.service.js';
export type {
  OAuthBrowserSessionClient,
  OAuthBrowserSessionResolution,
  OAuthOpenBrowserSessionInput,
  OAuthOpenedBrowserSession,
} from './application/browser-session/o-auth-browser-session.service.js';
export type { OAuthAuthorizationServerMetadata } from './application/get-authorization-server-metadata/o-auth-get-authorization-server-metadata.handler.js';
export type { JwksDocument } from './application/get-jwks/o-auth-get-jwks.handler.js';

// 3 - import services
import { OAuthBrowserSessionIssuerService } from './application/browser-session/o-auth-browser-session-issuer.service.js';
import { OAuthBrowserSessionService } from './application/browser-session/o-auth-browser-session.service.js';
import {
  generatePkceChallenge,
  generatePkceVerifier,
  PkceVerifierStoreService,
} from './application/browser-session/pkce/index.js';
import { OAuthCreateTokenAuthorizationCodeService } from './application/create-token/services/o-auth-create-token-authorization-code.service.js';
import { OAuthCreateTokenClientCredentialsService } from './application/create-token/services/o-auth-create-token-client-credentials.service.js';
import { OAuthCreateTokenRefreshService } from './application/create-token/services/o-auth-create-token-refresh.service.js';
import { OAuthCreateImpersonateTokenService } from './application/impersonate-token/services/o-auth-create-impersonate-token.service.js';
import { OAuthRevokeAccountSessionsService } from './application/revoke-token/services/o-auth-revoke-account-sessions.service.js';
import { OAuthRevokeTokenService } from './application/revoke-token/services/o-auth-revoke-token.service.js';
import { OAuthHubSessionService } from './application/session/o-auth-hub-session.service.js';
import { OAuthCompleteSignInService } from './application/sign-in/services/o-auth-complete-sign-in.service.js';
import { OAUTH_CIMD_DOCUMENT_FETCHER } from './domain/ports/index.js';
import { OAuthCimdHttpDocumentFetcherAdapter } from './infrastructure/o-auth-cimd-http-document-fetcher.adapter.js';

// 4 - import handlers
import { OAuthAuthorizeHandler } from './application/authorize/o-auth-authorize.handler.js';
import { OAuthCreateTokenHandler } from './application/create-token/o-auth-create-token.handler.js';
import { OAuthGetAuthorizationServerMetadataHandler } from './application/get-authorization-server-metadata/o-auth-get-authorization-server-metadata.handler.js';
import { OAuthGetJwksHandler } from './application/get-jwks/o-auth-get-jwks.handler.js';
import { OAuthCreateImpersonateTokenHandler } from './application/impersonate-token/o-auth-create-impersonate-token.handler.js';
import { OAuthRevokeTokenHandler } from './application/revoke-token/o-auth-revoke-token.handler.js';
import { OAuthConfirmTwoFactorEnrollmentHandler } from './application/sign-in/o-auth-confirm-two-factor-enrollment.handler.js';
import { OAuthSignInTwoFactorHandler } from './application/sign-in/o-auth-sign-in-two-factor.handler.js';
import { OAuthSignInHandler } from './application/sign-in/o-auth-sign-in.handler.js';
import { OAuthStartTwoFactorEnrollmentHandler } from './application/sign-in/o-auth-start-two-factor-enrollment.handler.js';

export const OAuthFlowsHandlers = [
  OAuthAuthorizeHandler,
  OAuthConfirmTwoFactorEnrollmentHandler,
  OAuthCreateImpersonateTokenHandler,
  OAuthCreateTokenHandler,
  OAuthGetAuthorizationServerMetadataHandler,
  OAuthGetJwksHandler,
  OAuthRevokeTokenHandler,
  OAuthSignInHandler,
  OAuthSignInTwoFactorHandler,
  OAuthStartTwoFactorEnrollmentHandler,
];

export const OAuthFlowsServices = [
  OAuthBrowserSessionIssuerService,
  OAuthBrowserSessionService,
  OAuthCompleteSignInService,
  OAuthCreateImpersonateTokenService,
  OAuthCreateTokenAuthorizationCodeService,
  OAuthCreateTokenClientCredentialsService,
  OAuthCreateTokenRefreshService,
  OAuthHubSessionService,
  OAuthRevokeAccountSessionsService,
  OAuthRevokeTokenService,
  { provide: OAUTH_CIMD_DOCUMENT_FETCHER, useClass: OAuthCimdHttpDocumentFetcherAdapter },
];
// 5 - export services
export {
  OAuthBrowserSessionIssuerService,
  OAuthBrowserSessionService,
  OAuthCompleteSignInService,
  OAuthCreateImpersonateTokenService,
  OAuthCreateTokenAuthorizationCodeService,
  OAuthCreateTokenClientCredentialsService,
  OAuthCreateTokenRefreshService,
  OAuthHubSessionService,
  OAuthRevokeAccountSessionsService,
  OAuthRevokeTokenService,
};

// Not in OAuthFlowsServices: `o-auth.module.ts` provides it through a factory.
export { generatePkceChallenge, generatePkceVerifier, PkceVerifierStoreService };

// 6 - export handlers
export {
  OAuthAuthorizeHandler,
  OAuthConfirmTwoFactorEnrollmentHandler,
  OAuthCreateImpersonateTokenHandler,
  OAuthCreateTokenHandler,
  OAuthGetAuthorizationServerMetadataHandler,
  OAuthGetJwksHandler,
  OAuthRevokeTokenHandler,
  OAuthSignInHandler,
  OAuthSignInTwoFactorHandler,
  OAuthStartTwoFactorEnrollmentHandler,
};
