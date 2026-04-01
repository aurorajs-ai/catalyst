import { environment } from 'environments/environment';
import type { GraphQLAuthHandler } from '../graphql.types';

export const auroraAuthHandler: GraphQLAuthHandler = {
  async getAuthorizationHeader(operationName: string | null): Promise<string | null> {
    if (operationName === 'oAuthCreateCredentials') {
      return `Basic ${btoa(environment.oAuth.applicationCode + ':' + environment.oAuth.applicationSecret)}`;
    }
    return null;
  },
  handleUnauthorized(): void {
    console.warn('[GraphQL] Unauthorized request — no auth handler configured');
  },
};
