import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize, map, tap } from 'rxjs';

import { parseGqlFields } from '../parse-gql-fields';

interface FindVariables {
  readonly query?: Record<string, unknown>;
  readonly constraint?: Record<string, unknown>;
  readonly headers?: Record<string, string>;
}

export function useGraphqlFind<T>(statement: DocumentNode, key: string, fields?: string) {
  const apollo = inject(Apollo);
  const items = signal<T[]>([]);
  const loading = signal(false);

  function findAll(variables?: FindVariables) {
    const query = fields
      ? parseGqlFields(statement, fields, variables?.query ?? {}, variables?.constraint ?? {})
      : statement;

    loading.set(true);
    return apollo
      .query<Record<string, T[]>>({
        query,
        variables,
        context: { headers: variables?.headers } as DefaultContext,
      })
      .pipe(
        map((result) => result.data?.[key] ?? []),
        tap((data) => items.set(data)),
        finalize(() => loading.set(false)),
      );
  }

  return {
    findAll,
    items: items.asReadonly(),
    loading: loading.asReadonly(),
  };
}
