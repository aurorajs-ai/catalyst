import { inject, Injector, runInInjectionContext, signal } from '@angular/core';
import type { TypedDocumentNode } from '@apollo/client/core';
import type { DocumentNode } from 'graphql';
import { finalize, tap } from 'rxjs';
import { queryGet } from '../../../modules/graphql/fetchers/query-get';
import type { FetchVariables } from '../../../modules/graphql/fetchers/types';

/**
 * static-graphql-documents (D3 clean break): no `fields?` parameter anymore
 * — see `use-graphql-find.ts` for the cast rationale.
 */
export function useGraphqlGet<T>(statement: DocumentNode, key: string) {
  const injector = inject(Injector);
  const items = signal<T[]>([]);
  const loading = signal(false);

  function get(variables?: FetchVariables) {
    loading.set(true);
    return runInInjectionContext(injector, () =>
      queryGet<Record<string, T[]>>(
        statement as TypedDocumentNode<Record<string, T[]>, FetchVariables>,
        key,
        variables,
      ),
    ).pipe(
      tap((data) => items.set(data)),
      finalize(() => loading.set(false)),
    );
  }

  return {
    get,
    items: items.asReadonly(),
    loading: loading.asReadonly(),
  };
}
