/**
 * The presented bearer token must not authenticate (wrong kind, revoked, expired, unknown row,
 * inactive account...). `description` becomes the RFC 6750 `error_description`.
 *
 * A plain `Error`, like `TokenIssuanceDisabledError`: the strategies stay transport-free and
 * `AuthenticationJwtGuard` is the single place that renders the 401 `invalid_token` response.
 */
export class InvalidTokenError extends Error {
  constructor(readonly description: string) {
    super(description);
    this.name = 'InvalidTokenError';
  }
}
