import { InjectionToken } from '@angular/core';

import type {
  GraphQLAuthHandler,
  GraphQLErrorHandler,
  GraphQLTranslationError,
} from './graphql.types';

const defaultErrorHandler: GraphQLErrorHandler = {
  handleGraphQLErrors(errors: readonly GraphQLTranslationError[]): void {
    for (const error of errors) {
      console.error(`[GraphQL Error ${error.statusCode}]: ${error.message}`);
    }
  },
  handleNetworkError(error: Error, statusCode?: number): void {
    console.error(`[Network Error${statusCode != null ? ` ${statusCode}` : ''}]:`, error.message);
  },
};

const defaultAuthHandler: GraphQLAuthHandler = {
  async getAuthorizationHeader(): Promise<string | null> {
    return null;
  },
  handleUnauthorized(): void {
    console.warn('[GraphQL] Unauthorized request — no auth handler configured');
  },
};

export const GRAPHQL_ERROR_HANDLER = new InjectionToken<GraphQLErrorHandler>(
  'GraphQLErrorHandler',
  { factory: () => defaultErrorHandler },
);

export const GRAPHQL_AUTH_HANDLER = new InjectionToken<GraphQLAuthHandler>('GraphQLAuthHandler', {
  factory: () => defaultAuthHandler,
});
