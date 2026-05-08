import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize, map, tap } from 'rxjs';

import { parseGqlFields } from '../parse-gql-fields';

interface FindByIdVariables {
  readonly constraint?: Record<string, unknown>;
  readonly headers?: Record<string, string>;
}

export function useGraphqlFindById<T>(statement: DocumentNode, key: string, fields?: string) {
  const apollo = inject(Apollo);
  const item = signal<T | null>(null);
  const loading = signal(false);

  function findById(id: string, variables?: FindByIdVariables) {
    const query = fields
      ? parseGqlFields(statement, fields, variables?.constraint ?? {})
      : statement;

    loading.set(true);
    return apollo
      .query<Record<string, T>>({
        query,
        variables: { id, ...variables },
        context: { headers: variables?.headers } as DefaultContext,
      })
      .pipe(
        map((result) => result.data?.[key] ?? null),
        tap((data) => item.set(data)),
        finalize(() => loading.set(false)),
      );
  }

  return {
    findById,
    item: item.asReadonly(),
    loading: loading.asReadonly(),
  };
}
