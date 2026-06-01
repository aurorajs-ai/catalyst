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
  refresh_token: string;
}

/** Inputs the password-grant sub-handler receives (after the composite handler strips the discriminator). */
export interface OAuthCreateTokenPasswordInput {
  clientId: string;
  clientSecret: string;
  username: string;
  password: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/** Inputs the refresh-grant sub-handler receives (after the composite handler strips the discriminator). */
export interface OAuthCreateTokenRefreshInput {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Canonical input accepted by the composite `OAuthCreateTokenHandler`. Both transports
 * (REST controller + GraphQL resolver) parse their on-wire shape into THIS shape, with
 * `grantType` already normalized to the canonical enum, and call `handler.main(input)`.
 *
 * The handler owns:
 *   - Client-credential validation (RFC 6749 §2.3.1: missing client → `invalid_client`).
 *   - Grant-required field validation (RFC 6749 §5.2: missing `username`/`password` for
 *     PASSWORD, missing `refreshToken` for REFRESH_TOKEN → `invalid_request`).
 *   - Unsupported grant dispatch (RFC 6749 §5.2: anything other than the supported set
 *     → `unsupported_grant_type`).
 *
 * Transports MUST NOT validate any of the above. They just extract fields from their
 * on-wire format and pass them as-is. If a field is absent or malformed, they pass
 * `undefined`/`''` and let the handler reject it — that keeps the RFC 6749 §5.2 policy
 * in ONE place, regardless of transport.
 *
 * `grantType: 'UNSUPPORTED'` is the transport's signal that the wire-format grant string
 * could not be mapped to a known canonical value (e.g., `grant_type=authorization_code`
 * in REST today). The handler rejects it.
 */
export interface OAuthCreateTokenInput {
  grantType: 'PASSWORD' | 'REFRESH_TOKEN' | 'UNSUPPORTED';
  /** Raw on-wire grant string when `grantType === 'UNSUPPORTED'`; useful for telemetry. */
  rawGrantType?: string;
  clientId: string;
  clientSecret: string;
  /** Required when `grantType === 'PASSWORD'`. */
  username?: string;
  /** Required when `grantType === 'PASSWORD'`. */
  password?: string;
  /** Required when `grantType === 'REFRESH_TOKEN'`. */
  refreshToken?: string;
  ipAddress: string | null;
  userAgent: string | null;
}

/**
 * Canonical input accepted by the composite `OAuthRevokeTokenHandler` (RFC 7009 token
 * revocation). Both transports (REST `POST /api/o-auth/revoke` + GraphQL `oAuthRevokeToken`)
 * parse their on-wire shape into THIS shape and call `handler.main(input)`.
 *
 * The handler owns the cheap presence checks — `invalid_client` on missing client
 * credentials (RFC 7009 §2.1 / RFC 6749 §2.3.1), `invalid_request` on a missing `token`. The
 * service authenticates the client against the store and revokes the token. Unknown,
 * malformed, and already-revoked tokens collapse to a successful no-op (RFC 7009 §2.2) so the
 * endpoint never reveals whether a token existed.
 */
export interface OAuthRevokeTokenInput {
  clientId: string;
  clientSecret: string;
  /** The token to revoke. For this provider the revocable credential is the refresh token. */
  token: string;
  /** RFC 7009 §2.1 hint; accepted but not required — the service treats `token` as a refresh token. */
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
