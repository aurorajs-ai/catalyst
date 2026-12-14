import { ForbiddenException, HttpStatus } from '@nestjs/common';

const DESCRIPTION = 'Impersonation cannot be started with a token issued to the MCP resource.';

/**
 * Defence in depth for the MCP audience confinement: a token issued to `MCP_RESOURCE_URL` is
 * refused by the authentication layer on every route but the MCP endpoint, so this is not reached
 * through the normal pipeline. Impersonation would sign a new token carrying the requester's
 * audience, so a misconfigured pipeline must not be able to mint one from a third-party credential.
 * It carries a `translation` like its siblings so that, should it ever reach the global error
 * toast, it never surfaces as an untranslated one.
 */
export class ImpersonationAudienceRefusedError extends ForbiddenException {
  constructor() {
    super({
      statusCode: HttpStatus.FORBIDDEN,
      error: 'impersonation_audience_refused',
      message: DESCRIPTION,
      error_description: DESCRIPTION,
      translation: 'navigation.Impersonation.Errors.AudienceRefused',
    });
  }
}
