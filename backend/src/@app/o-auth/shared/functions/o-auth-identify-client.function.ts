import type { OAuthClientIdentification } from '../../flows/domain/flows.types.js';
import { oAuthParseBasicAuth } from './o-auth-parse-basic-auth.function.js';

/**
 * Builds the client identification of a token or revocation request (RFC 6749 §2.3.1): the HTTP
 * Basic header when present, otherwise the `client_id` form parameter with no secret. A
 * `client_secret` form parameter is never read (RFC 6749 §2.3 allows one method per request).
 *
 * Pure transport mapping: it reports what the request carried and decides nothing. Whether that
 * method is acceptable is the declared `tokenEndpointAuthMethod` of the application, checked by
 * `oAuthAuthenticateApplication`. An absent or malformed identification yields an empty
 * `clientId`, which the composite handlers reject with `invalid_client`.
 */
export const oAuthIdentifyClient = (
  authorization: string | undefined,
  bodyClientId: unknown,
): OAuthClientIdentification => {
  if (authorization) {
    return { ...oAuthParseBasicAuth(authorization), clientAuthMethod: 'basic' };
  }

  return {
    clientId: typeof bodyClientId === 'string' ? bodyClientId : '',
    clientSecret: null,
    clientAuthMethod: 'none',
  };
};
