import { ForbiddenException, HttpStatus } from '@nestjs/common';

/**
 * Anti-escalation veto V3 (design D5) — the target account id equals the requester's own
 * account id. A no-op that would nonetheless mint an `act`-bearing token for oneself and
 * pollute the audit trail with a meaningless self-impersonation row.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationSelfError extends ForbiddenException {
  constructor() {
    super({ statusCode: HttpStatus.FORBIDDEN, error: 'impersonation_self_forbidden' });
  }
}
