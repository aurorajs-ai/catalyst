/**
 * Token issuance is DISABLED for the active authentication mode: in `aurora-hub` mode the hub owns
 * the signing key, in `none` mode issuance is switched off altogether. Only `local-provider` mode
 * holds local RSA key material.
 *
 * It exists so a caller can tell this MODE LIMITATION apart from a genuine signing failure (an
 * unreadable or invalid private key, a defect in the JWT library). Both used to surface as the same
 * untyped `Error`, which forced consumers into a blanket `catch` that reported every failure as the
 * mode limitation — a misleading message with the original cause discarded and logged nowhere.
 *
 * Deliberately a plain `Error`, not an `HttpException`: the domain layer must not depend on a
 * transport, and each consumer decides which refusal its own taxonomy exposes (the impersonation
 * flow, for instance, maps it to `ImpersonationUnavailableError`).
 */
export class TokenIssuanceDisabledError extends Error {
  constructor(readonly mode: string) {
    super(`token issuance disabled while OAUTH_STRATEGY=${mode}`);
    this.name = 'TokenIssuanceDisabledError';
  }
}
