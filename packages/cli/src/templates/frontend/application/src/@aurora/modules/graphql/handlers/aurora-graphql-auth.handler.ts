import { environment } from 'environments/environment';
import type { GraphQLAuthHandler } from '../graphql.types';

// Operations authenticated as the CLIENT (HTTP Basic, RFC 6749 §2.3.1 / RFC 7009 §2.1) rather
// than as the user (Bearer): login (no session yet) and logout/revocation (client-authenticated).
// Exported so the Apollo link's refresh scope guard shares one source of truth.
export const BASIC_AUTH_OPERATIONS = ['oAuthCreateToken', 'oAuthRevokeToken'];

// Shared Basic-credentials header for the client-authenticated operations. Used by both the
// DI-less default and the DI-aware factory below so the logic lives in one place.
function basicAuthorizationHeader(operationName: string | null): string | null {
  if (operationName && BASIC_AUTH_OPERATIONS.includes(operationName)) {
    return `Basic ${btoa(environment.oAuth.applicationCode + ':' + environment.oAuth.applicationSecret)}`;
  }
  return null;
}

/**
 * The GraphQL auth handler now owns ONLY the Basic-credentials header (design.md Decision 2 —
 * "Terminal sign-out is one of the three kinds [the coordinator owns]"; `inFlightRefresh`,
 * `signingOut`, and the impersonation-expiry branch all moved to
 * `SessionRecoveryCoordinatorService`, resolved LAZILY by the Apollo `ErrorLink` through a
 * captured `Injector` — see `apollo.factory.ts`). A single implementation now covers both the
 * DI-less default and the DI-aware factory case, since neither needs DI any more.
 */
export const auroraGraphqlAuthHandler: GraphQLAuthHandler = {
  async getAuthorizationHeader(operationName: string | null): Promise<string | null> {
    return basicAuthorizationHeader(operationName);
  },
};

/**
 * Kept as a factory function for backward-compatible wiring with `GRAPHQL_AUTH_HANDLER`'s
 * `useFactory` (see `apollo.provider.ts`) — it no longer needs DI itself.
 */
export function auroraGraphqlAuthHandlerFactory(): GraphQLAuthHandler {
  return auroraGraphqlAuthHandler;
}
