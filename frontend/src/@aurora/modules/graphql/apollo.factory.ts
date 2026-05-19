import { inject } from '@angular/core';
import { ApolloClient, ApolloLink, InMemoryCache } from '@apollo/client/core';
import { CombinedGraphQLErrors } from '@apollo/client/errors';
import { SetContextLink } from '@apollo/client/link/context';
import { ErrorLink } from '@apollo/client/link/error';
import { TranslocoService } from '@jsverse/transloco';
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore — apollo-upload-client@19 ships ESM modules without bundled types
import UploadHttpLink from 'apollo-upload-client/UploadHttpLink.mjs';
import { environment } from 'environments/environment';
import { isTokenExpired } from '../authentication/shared/authentication';
import { TokenStore } from '../authentication/shared/token-store.service';
import { extractGraphqlErrorTranslations } from './graphql';
import type { GraphQLOriginalError } from './graphql.types';
import { GRAPHQL_AUTH_HANDLER, GRAPHQL_ERROR_HANDLER } from './handlers/graphql.tokens';

export const apolloFactory = (): ApolloClient.Options => {
  const translocoService = inject(TranslocoService);
  const errorHandler = inject(GRAPHQL_ERROR_HANDLER);
  const authHandler = inject(GRAPHQL_AUTH_HANDLER);
  const tokenStore = inject(TokenStore);

  const headersLink = new SetContextLink(async (prevContext, operation) => {
    const headers: Record<string, string> = {};

    // merge any per-operation context headers.
    const previousHeaders = (prevContext as { headers?: unknown }).headers;
    if (previousHeaders && typeof previousHeaders === 'object') {
      Object.assign(headers, previousHeaders as Record<string, string>);
    }

    // timezone
    headers['X-Timezone'] = Intl.DateTimeFormat().resolvedOptions().timeZone;

    const handlerHeader = await authHandler.getAuthorizationHeader(operation.operationName ?? null);
    if (handlerHeader) {
      headers['Authorization'] = handlerHeader;
    } else {
      const token = tokenStore.accessToken();
      if (token && !isTokenExpired(token)) {
        headers['Authorization'] = `Bearer ${token}`;
      }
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

  const http = new UploadHttpLink({ uri: environment.api.graphql }) as ApolloLink;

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
