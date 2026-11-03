import { ForbiddenException, HttpStatus } from '@nestjs/common';

const DESCRIPTION = 'An account cannot impersonate itself.';

/**
 * Anti-escalation veto V3 (design D5) — the target account id equals the requester's own
 * account id. A no-op that would nonetheless mint an `act`-bearing token for oneself and
 * pollute the audit trail with a meaningless self-impersonation row.
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationSelfError extends ForbiddenException {
  constructor() {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_self_forbidden',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.Self',
    });
  }
}
