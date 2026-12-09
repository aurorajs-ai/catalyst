import { computed, inject, signal } from '@angular/core';
import type { TypedDocumentNode } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { firstValueFrom } from 'rxjs';
import type { DataTableData, RelationFilterSource } from '../../components/data-table/types';
import type { Option } from '../../components/types';
import { expandDisplayFieldTemplate } from '../../lib/expand-display-field-template';
import { useAsyncSearchList, type UseAsyncSearchListConfig } from '../../lib/use-async-search-list';
import type { RelationsBlock } from '../../query-dsl';

export interface RelationFilterSourceConfig {
  /** GraphQL list config of the target aggregate. */
  readonly listConfig: UseAsyncSearchListConfig<never>['listConfig'];
  /** Searchable column ids of the target — typically `getSearchableColumnIds(targetColumns)`. */
  readonly searchColumns: string[];
  /** The target's `front.displayField` template; it labels the options, the chips and the restore. */
  readonly displayFieldTemplate: string;
  /** Relations the label reads; sent on every search, load-more and by-id lookup. */
  readonly relations?: RelationsBlock;
}

/**
 * Data source of one relation filter column: searchable options, by-ids existence lookup and the
 * label cache that chips, the builder and the URL restore all read. Nothing BC-specific lives
 * here: the target's list config comes in as data. MUST be called from an injection context.
 */
export function useRelationFilterSource<T extends { id: string }>(
  config: RelationFilterSourceConfig,
): RelationFilterSource {
  const list = useAsyncSearchList<T>({
    listConfig: config.listConfig,
    searchColumns: config.searchColumns,
    relations: config.relations,
  });
  const apollo = inject(Apollo);

  const toOption = (row: T): Option => ({
    value: row.id,
    label: expandDisplayFieldTemplate(config.displayFieldTemplate, row as Record<string, unknown>),
  });

  // `list.options` is replaced by every search, so ids seen earlier are remembered here: a chip
  // keeps its name after the user searches for something else.
  const labels = signal<ReadonlyMap<string, string>>(new Map());
  const remember = (seen: readonly Option[]): void => {
    labels.update(
      (known) =>
        new Map([...known, ...seen.map((option) => [option.value, option.label] as const)]),
    );
  };

  const options = computed(() => list.options().map(toOption));

  async function onSearch(term: string): Promise<void> {
    await list.onSearch(term);
    remember(options());
  }

  async function onLoadMore(): Promise<void> {
    await list.onLoadMore();
    remember(options());
  }

  let firstPageRequested = false;
  function loadFirstPage(): void {
    if (firstPageRequested) return;
    firstPageRequested = true;
    void onSearch('');
  }

  // `errorPolicy: 'none'` makes a GraphQL error reject: under the app default ('all') it would
  // resolve as an empty page, i.e. "none of the ids exist", and a valid filter would be discarded.
  async function findByIds(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const result = await firstValueFrom(
      apollo.query<Record<string, DataTableData<T>>>({
        query: config.listConfig.queryPagination as TypedDocumentNode<
          Record<string, DataTableData<T>>
        >,
        variables: {
          query: {
            where: { id: { in: [...ids] } },
            ...(config.relations && { relations: config.relations }),
            limit: ids.length,
          },
        },
        errorPolicy: 'none',
      }),
    );
    const rows = result.data?.[config.listConfig.paginationKey]?.rows ?? [];
    remember(rows.map(toOption));
    return new Set(rows.map((row) => row.id));
  }

  return {
    options,
    loading: list.loading,
    labels: labels.asReadonly(),
    onSearch: (term) => void onSearch(term),
    onLoadMore: () => void onLoadMore(),
    loadFirstPage,
    findByIds,
  };
}
