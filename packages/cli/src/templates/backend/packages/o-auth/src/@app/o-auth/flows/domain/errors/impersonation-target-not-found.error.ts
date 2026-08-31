import { HttpStatus, NotFoundException } from '@nestjs/common';

/**
 * The target account does not exist, or exists but is inactive (design D5). Both conditions
 * collapse to the SAME error/status: the spec requires the refusal not reveal which of the two
 * applied, beyond the fact that the target is unusable.
 *
 * `statusCode` is included in the body so the NestJS Apollo driver's
 * `createTransformHttpErrorFn` sets `extensions.originalError`.
 */
export class ImpersonationTargetNotFoundError extends NotFoundException {
  constructor() {
    super({ statusCode: HttpStatus.NOT_FOUND, error: 'impersonation_target_not_found' });
  }
}
