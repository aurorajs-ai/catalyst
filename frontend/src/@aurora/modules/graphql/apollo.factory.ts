import { inject } from '@angular/core';
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { TranslocoService } from '@jsverse/transloco';
import { HttpLink } from 'apollo-angular/http';
import { environment } from 'environments/environment';
import { extractGraphqlErrorTranslations } from './graphql.functions';
import type { GraphQLOriginalError } from './graphql.types';
import { GRAPHQL_AUTH_HANDLER, GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';

export const apolloFactory = (): ApolloClient.Options => {
  const httpLink = inject(HttpLink);
  const translocoService = inject(TranslocoService);
  const errorHandler = inject(GRAPHQL_ERROR_HANDLER);
  const authHandler = inject(GRAPHQL_AUTH_HANDLER);

  const headersLink = new SetContextLink(async (prevContext, operation) => {
    const headers: Record<string, string> = {};

    // merge any per-operation context headers
    if (prevContext['headers'] && typeof prevContext['headers'] === 'object') {
      Object.assign(headers, prevContext['headers'] as unknown as Record<string, string>);
    }

    // timezone
    headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;

    // auth (pluggable — returns null by default until an auth handler is provided)
    const authHeader = await authHandler.getAuthorizationHeader(operation.operationName ?? null);
    if (authHeader) {
      headers['Authorization'] = authHeader;
    }

    return { headers };
  });

  const errorLink = new ErrorLink(({ error }) => {
    if (CombinedGraphQLErrors.is(error)) {
      // check for unauthorized errors that require sign-out
      const isUnauthorized = error.errors.some((graphqlError) => {
        const ext = graphqlError.extensions as Record<string, unknown> | undefined;
        const original = ext?.['originalError'] as GraphQLOriginalError | undefined;
        if (!original) return false;

        const msg = typeof original.message === 'string' ? original.message : '';
        return (
          (original.statusCode === 401 && msg.startsWith('OAuthAccessToken not allowed')) ||
          (original.statusCode === 404 && msg.startsWith('OAuthRefreshToken'))
        );
      });

      if (isUnauthorized) {
        authHandler.handleUnauthorized();
        return;
      }

      // translate and display errors
      const errorTranslations = extractGraphqlErrorTranslations(error.errors, (key, params) =>
        translocoService.translate(key, params),
      );

      if (errorTranslations.length > 0) {
        errorHandler.handleGraphQLErrors(errorTranslations);
      }
    } else {
      // network or other error
      const statusCode =
        'status' in error ? ((error as Record<string, unknown>)['status'] as number) : undefined;
      errorHandler.handleNetworkError(error, statusCode);
    }
  });

  const http = httpLink.create({ uri: environment.api.graphql });

  const link = ApolloLink.from([headersLink, errorLink, http]);

  const cache = new InMemoryCache();

  const defaultOptions: ApolloClient.DefaultOptions = {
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
