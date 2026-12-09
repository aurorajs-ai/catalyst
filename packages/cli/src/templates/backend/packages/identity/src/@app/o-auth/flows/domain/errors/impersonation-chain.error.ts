import { ForbiddenException, HttpStatus } from '@nestjs/common';

const DESCRIPTION = 'Impersonation cannot be started from within an already impersonated session.';

/**
 * Anti-escalation veto V2 (design D5) — the requester's own access token already carries an
 * `act` claim, i.e. the request is made from WITHIN an impersonated session. Impersonation
 * chains make the audit trail ambiguous (which actor is accountable?) and would defeat V1 by
 * composition (an impersonated admin session impersonating a peer admin).
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationChainError extends ForbiddenException {
  constructor() {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_chain_forbidden',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.Chain',
    });
  }
}
