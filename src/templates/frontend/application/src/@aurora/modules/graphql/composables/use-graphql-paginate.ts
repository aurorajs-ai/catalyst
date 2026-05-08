import { inject, signal } from '@angular/core';
import type { DefaultContext } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import type { DocumentNode } from 'graphql';
import { finalize, map, tap } from 'rxjs';

import type { DataTableData } from '../../../components/data-table/types';
import { parseGqlFields } from '../parse-gql-fields';

interface PaginateVariables {
  readonly query?: Record<string, unknown>;
  readonly constraint?: Record<string, unknown>;
  readonly headers?: Record<string, string>;
}

export function useGraphqlPaginate<T>(statement: DocumentNode, key: string, fields?: string) {
  const apollo = inject(Apollo);
  const pagination = signal<DataTableData<T> | null>(null);
  const loading = signal(false);

  function paginate(variables?: PaginateVariables) {
    const query = fields
      ? parseGqlFields(statement, fields, variables?.query ?? {}, variables?.constraint ?? {})
      : statement;

    loading.set(true);
    return apollo
      .query<Record<string, DataTableData<T>>>({
        query,
        variables,
        context: { headers: variables?.headers } as DefaultContext,
      })
      .pipe(
        map((result) => result.data?.[key] ?? { count: 0, total: 0, rows: [] }),
        tap((data) => pagination.set(data)),
        finalize(() => loading.set(false)),
      );
  }

  return {
    paginate,
    pagination: pagination.asReadonly(),
    loading: loading.asReadonly(),
  };
}
