import { ApolloLink } from '@apollo/client/core';
import { CombinedGraphQLErrors, ServerError } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { Observable } from 'rxjs';
import type { RenewalOutcome } from '../authentication/authentication.service';

export interface AuthenticationLinkDeps {
  accessToken: () => string | null;
  /** Shared among concurrent callers by its owner; the link only asks and waits. */
  renew: () => Promise<RenewalOutcome>;
}

/** What the error link shows for this: no connection, not a failure of the server. */
export class RenewalUnavailableError extends Error {
  constructor() {
    super('The session could not be renewed: no connection.');
  }
}

/**
 * Adds the bearer credential and, when the server says the access token is no longer valid, asks
 * for a renewal and repeats the request once. The retry runs the links after this one again, so
 * the new credential is the one sent.
 */
export function createAuthenticationLink({
  accessToken,
  renew,
}: AuthenticationLinkDeps): ApolloLink {
  const retryLink = new ErrorLink(({ error, operation, forward }) => {
    // The callback runs once per operation: the retry's own answer goes straight to the caller, so
    // a request is repeated at most once without a flag (measured by the spec "does not repeat").
    if (!isAccessTokenRejected(error)) return;

    return new Observable<ApolloLink.Result>((subscriber) => {
      void renew().then(
        (outcome) => {
          if (outcome === 'renewed') {
            forward(operation).subscribe(subscriber);
          } else if (outcome === 'unavailable') {
            subscriber.error(new RenewalUnavailableError());
          } else {
            // Rejected: the session already ended; the caller receives the original answer.
            subscriber.error(error);
          }
        },
        (failure: unknown) => subscriber.error(failure),
      );
    });
  });

  const credentialLink = new SetContextLink((previousContext) => {
    const token = accessToken();
    const previousHeaders = previousContext['headers'] as Record<string, string> | undefined;
    return {
      headers: token ? { ...previousHeaders, Authorization: `Bearer ${token}` } : previousHeaders,
    };
  });

  return ApolloLink.from([retryLink, credentialLink]);
}

function isAccessTokenRejected(error: unknown): boolean {
  if (ServerError.is(error)) return error.statusCode === 401;
  if (!CombinedGraphQLErrors.is(error)) return false;
  return error.errors.some((graphqlError) => {
    const original = graphqlError.extensions?.['originalError'] as
      { statusCode?: number; error?: string } | undefined;
    return original?.statusCode === 401 && original.error === 'invalid_token';
  });
}
