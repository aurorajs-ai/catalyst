import { BadRequestException, HttpStatus } from '@nestjs/common';

/**
 * Builds the translated `BadRequestException` the state-machine guards and adapters throw.
 *
 * The body shape is load-bearing: `statusCode` must be present (`HttpException.createBody` passes an
 * object through verbatim and `@nestjs/apollo` only publishes `extensions.originalError` when it is
 * truthy, so without it no toast reaches the user); `translation` is resolved client-side by
 * Transloco from `frontend/public/i18n/automation/*.json`; `message` is the degradation path for the Nest
 * log and the REST body.
 */
export function automationStateMachineBadRequest(
  key: string,
  message: string,
  params: Record<string, unknown>,
): BadRequestException {
  return new BadRequestException({
    statusCode: HttpStatus.BAD_REQUEST,
    message,
    translation: `automation.error.${key}`,
    params,
  });
}
