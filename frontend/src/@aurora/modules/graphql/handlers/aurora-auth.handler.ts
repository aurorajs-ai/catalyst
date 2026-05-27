import { environment } from 'environments/environment';
import type { GraphQLAuthHandler } from '../graphql.types';

// Operations authenticated as the CLIENT (HTTP Basic, RFC 6749 §2.3.1 / RFC 7009 §2.1) rather
// than as the user (Bearer): login (no session yet) and logout/revocation (client-authenticated).
const BASIC_AUTH_OPERATIONS = ['oAuthCreateToken', 'oAuthRevokeToken'];

export const auroraAuthHandler: GraphQLAuthHandler = {
  async getAuthorizationHeader(operationName: string | null): Promise<string | null> {
    if (operationName && BASIC_AUTH_OPERATIONS.includes(operationName)) {
      return `Basic ${btoa(environment.oAuth.applicationCode + ':' + environment.oAuth.applicationSecret)}`;
    }
    return null;
  },
  handleUnauthorized(): void {
    console.warn('[GraphQL] Unauthorized request — no auth handler configured');
  },
};
