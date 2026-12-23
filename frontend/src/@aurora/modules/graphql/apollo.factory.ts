import { inject, Injector } from '@angular/core';
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { TranslocoService } from '@jsverse/transloco';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — apollo-upload-client@20 ships ESM modules without bundled types
import UploadHttpLink from 'apollo-upload-client/UploadHttpLink.mjs';
import { environment } from 'environments/environment';
import {
  sessionFailureOf,
  SessionRecoveryCoordinatorService,
} from '../authentication/shared/session-recovery-coordinator.service';
import { SESSION_KEY_HEADER, SessionStore } from '../authentication/shared/session-store.service';
import { extractGraphqlErrorTranslations } from './graphql';
import type { GraphQLErrorHandler, GraphQLOriginalError } from './graphql.types';
import { GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';

// ---------------------------------------------------------------------------
// createAuroraGraphqlLinks — pure factory, injectable or testable
// ---------------------------------------------------------------------------

/** Operation-context key: the identity key that the operation was actually SENT with. */
const SENT_KEY_CONTEXT_KEY = '__sentIdentityKey';

/**
 * Dependencies accepted by createAuroraGraphqlLinks.
 * Splitting them out allows unit tests to pass a terminating mock link
 * instead of a real UploadHttpLink that would require a network and a URI.
 */
export interface AuroraGraphqlLinksDeps {
  translocoService: TranslocoService;
  errorHandler: GraphQLErrorHandler;
  sessionStore: Pick<SessionStore, 'identityKey'>;
  /**
   * Captured DI `Injector`, used to resolve `SessionRecoveryCoordinatorService` LAZILY — only
   * inside the error-link callback, when a session failure arrives — so the Apollo client never
   * acquires a construction-time dependency on it.
   */
  injector: Injector;
  /** The terminating link. Production code passes a real UploadHttpLink. */
  httpLink: ApolloLink;
}

/**
 * Builds and returns the composed Apollo link chain: [errorLink, headersLink, httpLink]. Every
 * operation goes with the session cookie and the identity key, and is sent once.
 */
export const createAuroraGraphqlLinks = ({
  translocoService,
  errorHandler,
  sessionStore,
  injector,
  httpLink,
}: AuroraGraphqlLinksDeps): ApolloLink => {
  const headersLink = new SetContextLink((prevContext) => {
    const headers: Record<string, string> = {};

    // merge any per-operation context headers.
    const previousHeaders = (prevContext as { headers?: unknown }).headers;
    if (previousHeaders && typeof previousHeaders === 'object') {
      Object.assign(headers, previousHeaders as Record<string, string>);
    }

    // timezone
    headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const identityKey = sessionStore.identityKey();
    if (identityKey) headers[SESSION_KEY_HEADER] = identityKey;

    // `credentials` in the context also covers the multipart request of an upload.
    return { headers, credentials: 'include', [SENT_KEY_CONTEXT_KEY]: identityKey };
  });

  const errorLink = new ErrorLink(({ error, operation }) => {
    if (CombinedGraphQLErrors.is(error)) {
      const failure = error.errors
        .map((graphqlError) => {
          const original = graphqlError.extensions?.['originalError'] as
            GraphQLOriginalError | undefined;
          return sessionFailureOf(original?.statusCode, original?.error);
        })
        .find((candidate) => candidate !== null);

      // The coordinator owns the notice; the caller still receives the error.
      if (failure) {
        const sentKey = operation.getContext()[SENT_KEY_CONTEXT_KEY] as string | null;
        injector.get(SessionRecoveryCoordinatorService).handle(failure, sentKey);
        return;
      }

      // Per-operation opt-in: callers may set context.skipGlobalErrors to suppress specific
      // RFC 6749 error codes from the global toast (e.g. 'invalid_grant' for inline display).
      // skipCodes is passed directly into extractGraphqlErrorTranslations so errors are filtered
      // BEFORE translation — no index-drift possible in multi-error responses.
      const ctx = operation.getContext() as Record<string, unknown>;
      const skipCodes = Array.isArray(ctx['skipGlobalErrors'])
        ? (ctx['skipGlobalErrors'] as string[])
        : [];

      const toastErrors = extractGraphqlErrorTranslations(
        error.errors,
        (key, params) => translocoService.translate(key, params),
        skipCodes,
      );

      if (toastErrors.length > 0) {
        errorHandler.handleGraphQLErrors(toastErrors);
      }
    } else {
      // network or other error
      const statusCode =
        'status' in error ? ((error as Record<string, unknown>)['status'] as number) : undefined;
      errorHandler.handleNetworkError(error, statusCode);
    }
  });

  return ApolloLink.from([errorLink, headersLink, httpLink]);
};

// ---------------------------------------------------------------------------
// apolloFactory — Angular DI entry point
// ---------------------------------------------------------------------------

export const apolloFactory = (): ApolloClient.Options => {
  const translocoService = inject(TranslocoService);
  const errorHandler = inject(GRAPHQL_ERROR_HANDLER);
  const sessionStore = inject(SessionStore);
  // Captured, never dereferenced here — only inside the error-link callback.
  const injector = inject(Injector);

  const http = new UploadHttpLink({ uri: environment.api.graphql }) as ApolloLink;

  const link = createAuroraGraphqlLinks({
    translocoService,
    errorHandler,
    sessionStore,
    injector,
    httpLink: http,
  });

  const cache = new InMemoryCache();

  const defaultOptions: ApolloClient.DefaultOptions.Input = {
    watchQuery: {
      fetchPolicy: 'no-cache',
      errorPolicy: 'ignore',
    },
    query: {
      fetchPolicy: 'no-cache',
      errorPolicy: 'all',
    },
  };

  return { link, cache, defaultOptions };
};
