import { inject } from '@angular/core';
import type { ApolloLink, DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import type { Observable } from 'rxjs';

export function mutateDelete(
  mutation: DocumentNode,
  query: Record<string, unknown>,
  constraint?: Record<string, unknown>,
  headers?: Record<string, string>,
): Observable<ApolloLink.Result<Record<string, unknown>>> {
  const apollo = inject(Apollo);
  return apollo.mutate<Record<string, unknown>>({
    mutation,
    variables: { query, constraint },
    context: { headers } as DefaultContext,
  });
}
