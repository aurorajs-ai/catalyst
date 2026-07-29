import { computed } from '@angular/core';
import type { DocumentNode } from 'graphql';
import { useGraphqlDeleteById } from '../atoms/graphql/use-graphql-delete-by-id';
import { useGraphqlPaginate } from '../atoms/graphql/use-graphql-paginate';

interface GraphqlListConfig {
  readonly queryPagination: DocumentNode;
  readonly paginationKey: string;
  // static-graphql-documents (R1 follow-up): optional — the codegen omits
  // `mutationDeleteObjectById` entirely from `<MOD>_LIST_CONFIG` when the
  // backend doesn't implement `deleteById` (excludedOperations). `deleteById`
  // below is `undefined` in that case (no delete UI is ever generated to call
  // it — see `<mod>-list.component.ts`'s `deleteByIdExcluded` gate).
  readonly mutationDeleteObjectById?: DocumentNode;
}

export function useGraphqlList<T>(config: GraphqlListConfig) {
  const paginateComposable = useGraphqlPaginate<T>(config.queryPagination, config.paginationKey);
  const deleteComposable = config.mutationDeleteObjectById
    ? useGraphqlDeleteById(config.mutationDeleteObjectById)
    : undefined;

  const loading = computed(
    () => paginateComposable.loading() || (deleteComposable?.loading() ?? false),
  );

  return {
    paginate: paginateComposable.paginate,
    pagination: paginateComposable.pagination,
    deleteById: deleteComposable?.deleteById,
    loading,
  };
}

export type GraphqlList<T> = ReturnType<typeof useGraphqlList<T>>;
