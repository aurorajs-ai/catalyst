import { ForbiddenException, HttpStatus } from '@nestjs/common';

/**
 * Anti-escalation veto V2 (design D5) — the requester's own access token already carries an
 * `act` claim, i.e. the request is made from WITHIN an impersonated session. Impersonation
 * chains make the audit trail ambiguous (which actor is accountable?) and would defeat V1 by
 * composition (an impersonated admin session impersonating a peer admin).
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationChainError extends ForbiddenException {
  constructor() {
    super({ statusCode: HttpStatus.FORBIDDEN, error: 'impersonation_chain_forbidden' });
  }
}
