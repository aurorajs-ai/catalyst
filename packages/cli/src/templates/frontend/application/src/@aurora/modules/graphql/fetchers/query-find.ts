import { inject } from '@angular/core';
import type { DefaultContext, TypedDocumentNode } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { map, type Observable } from 'rxjs';
import type { FetchVariables } from './types';

/**
 * static-graphql-documents (D3 clean break): no `fields?` parameter anymore —
 * the codegen emits a real GraphQL fragment spread + interpolated definition
 * in every document, so the passed `statement` is complete as-is (no runtime
 * `#FIELDS` composition, no `parseGqlFields`).
 *
 * `TData`/`TKey` are INFERRED from the passed `TypedDocumentNode` and the
 * literal `key` string — the caller no longer supplies `<T>` by hand.
 */
export function queryFind<TData extends object, TKey extends keyof TData & string = keyof TData & string>(
  statement: TypedDocumentNode<TData, FetchVariables>,
  key: TKey,
  variables?: FetchVariables,
): Observable<TData[TKey] | null> {
  const apollo = inject(Apollo);

  return apollo
    .query<TData, FetchVariables>({
      query: statement,
      variables,
      context: { headers: variables?.headers } as DefaultContext,
    })
    .pipe(map((result) => result.data?.[key] ?? null));
}
