import { ForbiddenException } from '@nestjs/common';
import { oAuthIsAllowedOrigin } from './o-auth-is-allowed-origin.function.js';

/**
 * The anti login-CSRF gate of every endpoint that can establish a hub session (BR-OAUTH-HUBSESSION-007).
 * Each controller calls it FIRST: before any credential, challenge or code is looked at, so a
 * forged cross-site post consumes nothing. The structural `req` keeps this free of Express types.
 */
export const oAuthAssertAllowedOrigin = (
  req: {
    headers: { origin?: string };
    protocol: string;
    get: (name: string) => string | undefined;
  },
  allowlist: string | undefined,
): void => {
  const ownOrigin = `${req.protocol}://${req.get('host')}`;

  if (!oAuthIsAllowedOrigin(req.headers.origin, allowlist, ownOrigin)) {
    throw new ForbiddenException({
      error: 'access_denied',
      statusCode: 403,
      error_description: 'The request Origin is missing or not allowed.',
    });
  }
};
