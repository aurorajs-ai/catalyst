import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';

const DESCRIPTION =
  'Impersonation token issuance is not available under the current OAuth strategy.';

/**
 * C3 fix (judgment day, round 1): the impersonate-token flow is registered UNCONDITIONALLY
 * (`@api/o-auth/flows/index.ts` spreads its controller/resolver regardless of `OAUTH_STRATEGY`),
 * but `IJwtSigner.signAccess` only works in `local-provider` mode — in `aurora-hub` or `none` mode
 * `JwtSignerAdapter` never constructs a `JwtService` and `signAccess` throws a raw, untyped `Error`
 * (`jwt-signer.adapter.ts:125`). Left uncaught, that raw `Error` fell through NestJS's default
 * exception filter as an unhandled 500 instead of a typed refusal the caller can distinguish from
 * every other failure mode of this flow.
 *
 * Gating transport REGISTRATION on `OAUTH_STRATEGY` (so the endpoint would not exist at all outside
 * local-provider mode) was considered and rejected as out of scope for this fix — a bigger, separate
 * architectural change (conditional module wiring). Refusing cleanly at the flow, the same way
 * V1/V2/V3 and the target checks already do, is enough. 503 because the condition is a deployment
 * mode, not a client input problem — the SAME status class `ImpersonationPermissionRefreshFailedError`
 * uses for its own infrastructural refusal. See `design.md` — "Mode limitation" note.
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationUnavailableError extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'impersonation_unavailable',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.Unavailable',
    });
  }
}
