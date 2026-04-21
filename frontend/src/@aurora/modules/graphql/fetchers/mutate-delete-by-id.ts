import { inject } from '@angular/core';
import type { DefaultContext, FetchResult } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import type { Observable } from 'rxjs';

export function mutateDeleteById(
  mutation: DocumentNode,
  id: string,
  headers?: Record<string, string>,
): Observable<FetchResult<Record<string, unknown>>> {
  const apollo = inject(Apollo);
  return apollo.mutate<Record<string, unknown>>({
    mutation,
    variables: { id },
    context: { headers } as DefaultContext,
  });
}
