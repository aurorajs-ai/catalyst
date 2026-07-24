import { inject, Injector, runInInjectionContext, signal } from '@angular/core';
import type { TypedDocumentNode } from '@apollo/client/core';
import type { DocumentNode } from 'graphql';
import { finalize, tap } from 'rxjs';
import { queryFind } from '../../../modules/graphql/fetchers/query-find';
import type { FetchVariables } from '../../../modules/graphql/fetchers/types';

/**
 * static-graphql-documents (D3 clean break): no `fields?` parameter anymore
 * — `statement` already carries its full selection (fragment spread). The
 * `<Record<string, T>>` cast bridges the loose `DocumentNode` this atom
 * accepts (any aggregate, any op) into the fetcher's `TypedDocumentNode`
 * contract, keyed generically by `key`.
 */
export function useGraphqlFind<T>(statement: DocumentNode, key: string) {
  const injector = inject(Injector);
  const item = signal<T | null>(null);
  const loading = signal(false);

  function find(variables?: FetchVariables) {
    loading.set(true);
    return runInInjectionContext(injector, () =>
      queryFind<Record<string, T>>(
        statement as TypedDocumentNode<Record<string, T>, FetchVariables>,
        key,
        variables,
      ),
    ).pipe(
      tap((data) => item.set(data)),
      finalize(() => loading.set(false)),
    );
  }

  return {
    find,
    item: item.asReadonly(),
    loading: loading.asReadonly(),
  };
}
