import { ForbiddenException, HttpStatus } from '@nestjs/common';

/**
 * Anti-escalation veto V1 (design D5) — the target account itself holds
 * `oAuth.credential.impersonalize`. Impersonating a peer administrator would turn a single
 * compromised operator account into every operator account. Evaluated AFTER the target's
 * permission snapshot is refreshed for this request, never against a stale one.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationTargetPrivilegedError extends ForbiddenException {
  constructor() {
    super({ statusCode: HttpStatus.FORBIDDEN, error: 'impersonation_target_privileged' });
  }
}
