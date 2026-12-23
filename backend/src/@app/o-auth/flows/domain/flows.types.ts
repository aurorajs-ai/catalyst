/**
 * Domain types for OAuth2 protocol flows in `@app/o-auth/flows/`. Transport-agnostic
 * input + response shapes consumed by the composite handlers (create-token, get-jwks, …)
 * and produced by the variant-specific services. Aggregates over all flows so future
 * additions (revoke-token, introspect-token, …) declare their own input/response types
 * here instead of fragmenting across multiple files.
 *
 * The types are LIVE business contracts — Hexagonal `domain/` layer — so they live next
 * to the domain errors and depend on nothing framework-specific.
 */

/**
 * RFC 6749 §5.1 — Successful Response payload returned by POST /api/o-auth/token.
 * `expires_in` is the access token lifetime in seconds from the moment of issuance.
 */
export interface OAuthCreateTokenResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
  /** Absent for `client_credentials`: RFC 6749 §4.4.3 says a refresh token SHOULD NOT be included. */
  refresh_token?: string;
}

/**
 * How a request identified its client at the token and revocation endpoints (RFC 6749 §2.3.1):
 *   - `basic`: the HTTP Basic header carried `client_id:client_secret`.
 *   - `none`: no Basic header; the client named itself with the `client_id` form parameter and
 *     `clientSecret` is `null`. A `client_secret` form parameter is never read.
 *
 * The transports only report what the request carried. Whether that is acceptable is decided
 * against the application's declared `tokenEndpointAuthMethod` by `oAuthAuthenticateApplication`.
 */
export interface OAuthClientIdentification {
  clientId: string;
  clientSecret: string | null;
  clientAuthMethod: 'basic' | 'none';
}

/** Inputs the refresh-grant sub-handler receives (after the composite handler strips the discriminator). */
export interface OAuthCreateTokenRefreshInput extends OAuthClientIdentification {
  refreshToken: string;
  /** RFC 8707 resource indicator. When present it must equal the audience of the rotated access row. */
  resource?: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/** Inputs the authorization-code grant sub-service receives (after the composite handler strips the discriminator). */
export interface OAuthCreateTokenAuthorizationCodeInput extends OAuthClientIdentification {
  /** The authorization code issued by `GET /api/o-auth/authorize`. */
  code: string;
  /** Must exactly match the `redirect_uri` recorded when the code was issued. */
  redirectUri: string;
  /** PKCE code verifier — raw random string whose S256 hash must match the stored code_challenge. */
  codeVerifier: string;
  /** RFC 8707 resource indicator. When present it must equal the resource bound to the code. */
  resource?: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/** Inputs the client-credentials grant sub-service receives: the client identification only. */
export interface OAuthCreateTokenClientCredentialsInput extends OAuthClientIdentification {
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Canonical input accepted by the composite `OAuthCreateTokenHandler`. The REST controller
 * parses its on-wire shape into THIS shape, with `grantType` already normalized to the
 * canonical enum, and calls `handler.main(input)`.
 *
 * The handler owns:
 *   - Client identification (RFC 6749 §2.3.1: missing `client_id` → `invalid_client`).
 *   - Grant-required field validation (RFC 6749 §5.2: missing `refreshToken` for
 *     REFRESH_TOKEN → `invalid_request`).
 *   - Unsupported grant dispatch (RFC 6749 §5.2: anything other than the supported set
 *     → `unsupported_grant_type`).
 *
 * Transports MUST NOT validate any of the above. They just extract fields from their
 * on-wire format and pass them as-is. If a field is absent or malformed, they pass
 * `undefined`/`''` and let the handler reject it — that keeps the RFC 6749 §5.2 policy
 * in ONE place, regardless of transport.
 *
 * `grantType: 'UNSUPPORTED'` is the transport's signal that the wire-format grant string
 * could not be mapped to a known canonical value. The handler rejects it with
 * `unsupported_grant_type`.
 */
export interface OAuthCreateTokenInput extends OAuthClientIdentification {
  grantType: 'REFRESH_TOKEN' | 'AUTHORIZATION_CODE' | 'CLIENT_CREDENTIALS' | 'UNSUPPORTED';
  /** Raw on-wire grant string when `grantType === 'UNSUPPORTED'`; useful for telemetry. */
  rawGrantType?: string;
  /** Required when `grantType === 'REFRESH_TOKEN'`. */
  refreshToken?: string;
  /** Required when `grantType === 'AUTHORIZATION_CODE'`. The authorization code from the redirect. */
  code?: string;
  /** Required when `grantType === 'AUTHORIZATION_CODE'`. Must match the redirect_uri bound to the code. */
  redirectUri?: string;
  /** Required when `grantType === 'AUTHORIZATION_CODE'`. PKCE code verifier for S256 verification. */
  codeVerifier?: string;
  /** Optional RFC 8707 resource indicator for the REFRESH_TOKEN and AUTHORIZATION_CODE grants. */
  resource?: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Input accepted by `OAuthSignInHandler` (`POST /api/o-auth/sign-in`). The transport passes the
 * JSON body fields as-is; the handler rejects a missing or empty one with `invalid_request`.
 */
export interface OAuthSignInInput {
  username?: string;
  password?: string;
}

/**
 * Result of the credentials sign-in. `session`: no second factor was needed and the session exists;
 * the controller needs the three values to sign the `hub_session` cookie, and no token is part of
 * it. `second-factor`: the password was right but a second step must finish the sign-in; nothing
 * was created and the client holds only the challenge.
 */
export type OAuthSignInResult =
  | ({ kind: 'session' } & OAuthHubSessionGrant)
  | { kind: 'second-factor'; step: 'totp' | 'enroll'; challenge: string };

/** The verified account and the session created for it. */
export interface OAuthHubSessionGrant {
  accountId: string;
  sessionId: string;
  expiresAt: Date;
}

/**
 * Input accepted by `OAuthSignInTwoFactorHandler` (`POST /api/o-auth/sign-in/two-factor`): the
 * challenge and exactly one proof. The handler rejects a missing, empty or doubled one with
 * `invalid_request`.
 */
export interface OAuthSignInTwoFactorInput {
  challenge?: string;
  code?: string;
  recoveryCode?: string;
}

/** Input of `OAuthStartTwoFactorEnrollmentHandler` (`POST /api/o-auth/sign-in/two-factor/enrollment`). */
export interface OAuthStartTwoFactorEnrollmentInput {
  challenge?: string;
}

export interface OAuthStartTwoFactorEnrollmentResult {
  otpauthUri: string;
  secret: string;
}

/** Input of `OAuthConfirmTwoFactorEnrollmentHandler` (`…/enrollment/confirmation`). */
export interface OAuthConfirmTwoFactorEnrollmentInput {
  challenge?: string;
  code?: string;
}

/** The session created by the confirmation and the recovery codes, which are shown this once. */
export interface OAuthConfirmTwoFactorEnrollmentResult extends OAuthHubSessionGrant {
  recoveryCodes: string[];
}

/**
 * Input accepted by `OAuthAuthorizeHandler` for the Authorization Code flow entry point
 * (`GET /api/o-auth/authorize`). Carries the RFC 6749 §4.1.1 + RFC 7636 PKCE query parameters,
 * plus the accountId extracted from the hub_session cookie (null when no session is present).
 */
export interface OAuthAuthorizeInput {
  /** Application code (OAuthApplication.code) — public client_id in the OAuth sense. */
  clientId: string;
  /** Must exactly match OAuthClient.redirect (D5 — exact match only). */
  redirectUri: string;
  /** Must be 'code' — only response_type=code is supported. */
  responseType: string;
  /** Non-empty opaque value echoed back on redirect; validated by the satellite (D5). */
  state: string;
  /** Space-separated scope string (cosmetic per D6). May be undefined. */
  scope?: string;
  /** PKCE code challenge (RFC 7636 §4.2). Required; absent value triggers invalid_request. */
  codeChallenge: string;
  /** Must be 'S256'. 'plain' and absent both trigger invalid_request (D3). */
  codeChallengeMethod: string;
  /** RFC 8707 resource indicator. Accepted only when equal to `MCP_RESOURCE_URL`; else `invalid_target`. */
  resource?: string;
  /** Account ID extracted from the verified hub_session cookie. null = no session. */
  accountId: string | null;
  /** `createdAt` of that session's row; null or absent when unknown. Read only for CIMD clients. */
  sessionCreatedAt?: Date | null;
  /** Full original URL of the /authorize request (used to build the continue= redirect). */
  authorizeUrl: string;
}

/** Discriminated result returned by `OAuthAuthorizeHandler`. */
export type OAuthAuthorizeResult = OAuthAuthorizeCodeResult | OAuthAuthorizeRedirectResult;

/**
 * Session is present and valid — code has been minted and the handler has computed
 * the redirect URL that carries `code` + `state`. The controller issues 302.
 */
export interface OAuthAuthorizeCodeResult {
  kind: 'code';
  /** Full redirect URL: `${redirect_uri}?code=<code>&state=<state>`. */
  redirectUrl: string;
}

/**
 * Session is absent — the handler has computed the sign-in redirect URL.
 * The controller issues 302 to `{frontend}/sign-in?continue=<authorizeUrl>`.
 */
export interface OAuthAuthorizeRedirectResult {
  kind: 'redirect';
  /** Full sign-in page URL: `${frontendUrl}/sign-in?continue=<encoded-authorize-url>`. */
  signInUrl: string;
}

/**
 * Canonical input accepted by the composite `OAuthRevokeTokenHandler` (RFC 7009 token
 * revocation). The REST controller (`POST /api/o-auth/revoke`) parses its on-wire shape into
 * THIS shape and calls `handler.main(input)`.
 *
 * The handler owns the cheap presence checks — `invalid_client` on a missing `client_id`
 * (RFC 7009 §2.1 / RFC 6749 §2.3.1), `invalid_request` on a missing `token`. The
 * service authenticates the client against the store and revokes the token. Unknown,
 * malformed, and already-revoked tokens collapse to a successful no-op (RFC 7009 §2.2) so the
 * endpoint never reveals whether a token existed.
 */
export interface OAuthRevokeTokenInput extends OAuthClientIdentification {
  /** The token to revoke: a refresh token (opaque) or an access token (JWT). */
  token: string;
  /** RFC 7009 §2.1 hint; advisory — the service tells the two kinds apart by verifying the value. */
  tokenTypeHint?: string;
}

/**
 * RFC 7009 §2.2 — the revocation endpoint always answers success. `revoked` is therefore
 * always `true`; it exists so the transports have a concrete value to map (REST 200, GraphQL
 * `true`) and never leaks whether the presented token actually existed.
 */
export interface OAuthRevokeTokenResponse {
  revoked: boolean;
}

/**
 * Canonical input accepted by the composite `OAuthCreateImpersonateTokenHandler`. Its transport
 * (GraphQL `oAuthCreateImpersonateToken`) parses its on-wire shape into THIS shape and calls
 * `handler.main(input)`. The transport is already guarded by `@Auth('oAuth.credential.impersonalize')`, so `requesterAccountId` here is always the
 * JWT-authenticated caller — NOT a client-supplied value.
 *
 * The handler owns the three anti-escalation vetoes (D5) and the not-found/inactive/no-client
 * refusal; the service owns the permission-refreshing load, issuance, and the audit write.
 */
export interface OAuthCreateImpersonateTokenInput {
  /** The account to impersonate. */
  targetAccountId: string;
  /** The JWT-authenticated caller — the real actor requesting the impersonation. */
  requesterAccountId: string;
  /**
   * V2's source of truth: the requester's OWN principal's `impersonatedBy`
   * (`AuthenticatedAccount.impersonatedBy`, propagated by `LocalProviderAdapter.validate`).
   * Non-null means the requester is themselves inside an impersonated session — no
   * impersonation chains (design D5, V2).
   */
  requesterImpersonatedBy: string | null;
  /**
   * The audience (`aud`) of the requester's own bearer token, taken from the authenticated
   * principal. An impersonation has no client authentication, so the token it issues inherits this
   * audience. `null` when the principal did not come from a token.
   */
  requesterAudience: string | null;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Response for a successful impersonation (design D4). Deliberately NOT `OAuthCreateTokenResponse`
 * / `OAuthTokens`: an impersonation credential is access-token-only, non-renewable, and carries no
 * `refresh_token` field at all — a distinct shape prevents a client from ever expecting one.
 */
export interface OAuthCreateImpersonateTokenResponse {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number;
}

/**
 * What the browser may know about its session (`GET /auth/session`, `POST /auth/token`). Every
 * field is always present; without a session all but the first are null.
 */
export interface OAuthBrowserSessionState {
  isAuthenticated: boolean;
  accountId: string | null;
  /** The operator behind an impersonation. */
  actorAccountId: string | null;
  identityKey: string | null;
  /** ISO 8601 instant at which the session ends. */
  expiresAt: string | null;
}
