import { BadRequestException, HttpStatus } from '@nestjs/common';

const DESCRIPTION = 'Target account has no associated OAuth client and cannot be impersonated.';

/**
 * The target account exists and is active but has no associated `clientId` (design D5). Distinct
 * error class from `ImpersonationTargetNotFoundError` on purpose — `clientId` is required to
 * persist the `OAuthAccessToken` row (`AuthenticatedAccount.clientId`, the same value legacy
 * resolved via `OAuthFindClientByIdQuery`).
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationTargetNoClientError extends BadRequestException {
  constructor() {
    super({
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'impersonation_target_no_client',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.TargetNoClient',
    });
  }
}
