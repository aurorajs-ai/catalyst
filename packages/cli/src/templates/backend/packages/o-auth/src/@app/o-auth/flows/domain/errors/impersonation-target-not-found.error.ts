import { HttpStatus, NotFoundException } from '@nestjs/common';

const DESCRIPTION = 'Target account is not available for impersonation.';

/**
 * The target account does not exist, or exists but is inactive (design D5). Both conditions
 * collapse to the SAME error/status: the spec requires the refusal not reveal which of the two
 * applied, beyond the fact that the target is unusable. `message` is worded neutrally for the
 * same reason — it MUST NOT distinguish "unknown account" from "inactive account", or the
 * refusal becomes an account-existence oracle.
 *
 * `statusCode` and `error` are included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`. `message` and `translation` are
 * ALSO required, unlike this class's `/token`-only siblings (`invalid-client.error.ts` etc.):
 * this mutation is fired from the ordinary IAM account list UI action, not the sign-in flow, so
 * it reaches the GLOBAL error toast (`aurora-graphql-error.handler.ts`) instead of being
 * suppressed via `context.skipGlobalErrors` — see design.md D5, "frontend toast requires
 * message+translation".
 */
export class ImpersonationTargetNotFoundError extends NotFoundException {
  constructor() {
    super({
      statusCode: HttpStatus.NOT_FOUND,
      error: 'impersonation_target_not_found',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.TargetNotFound',
    });
  }
}
