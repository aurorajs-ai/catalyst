import { ForbiddenException, HttpStatus } from '@nestjs/common';

/**
 * Anti-escalation veto V1 (design D5) — the target account itself holds
 * `oAuth.credential.impersonalize`. Impersonating a peer administrator would turn a single
 * compromised operator account into every operator account. Evaluated AFTER the target's
 * permission snapshot is refreshed for this request, never against a stale one.
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationTargetPrivilegedError extends ForbiddenException {
  constructor() {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_target_privileged',
      message: 'Target account holds a permission that would let the impersonator escalate access.',
      translation: 'navigation.Impersonation.Errors.TargetPrivileged',
    });
  }
}
