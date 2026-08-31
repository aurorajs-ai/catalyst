import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * The target account exists and is active but has no associated `clientId` (design D5). Distinct
 * error class from `ImpersonationTargetNotFoundError` on purpose — `clientId` is required to
 * persist the `OAuthAccessToken` row (`AuthenticatedAccount.clientId`, the same value legacy
 * resolved via `OAuthFindClientByIdQuery`).
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationTargetNoClientError extends BadRequestException {
  constructor() {
    super({ statusCode: HttpStatus.BAD_REQUEST, error: 'impersonation_target_no_client' });
  }
}
