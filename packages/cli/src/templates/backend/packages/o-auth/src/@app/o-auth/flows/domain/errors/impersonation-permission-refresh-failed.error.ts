import { HttpStatus, ServiceUnavailableException } from '@nestjs/common';

/**
 * F3 fix (security review, gate 12.2): V1 (design D5) MUST evaluate the target's FRESH
 * permission snapshot, never a stale one — that is the whole point of requesting the refresh
 * before the veto. If the refresh itself cannot be performed (roles query error, persistence
 * error), silently falling back to the stored snapshot — as the token-issuance grants correctly
 * do (BR-IAM-ACCOUNT-001's fail-soft rationale) — would let V1 evaluate data that might already
 * be missing a since-revoked `oAuth.credential.impersonalize` grant: the veto would fail OPEN.
 *
 * The impersonation flow therefore fails CLOSED instead: `IAccountLoader.loadById(..., {
 * refreshPermissions: 'strict' })` rethrows on a refresh failure, and the handler surfaces THIS
 * error rather than either propagating the raw internal error or silently proceeding. 503
 * because the condition is transient and infrastructural (a downstream query/write failed), not
 * a client input problem.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationPermissionRefreshFailedError extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: HttpStatus.SERVICE_UNAVAILABLE,
      error: 'impersonation_permission_refresh_failed',
    });
  }
}
