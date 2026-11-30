import { computed, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RelationFilterSource } from '../../components/data-table/types';
import type { Option } from '../../components/types';
import { expandDisplayFieldTemplate } from '../../lib/expand-display-field-template';
import { useAsyncSearchList, type UseAsyncSearchListConfig } from '../../lib/use-async-search-list';
import { useGraphqlPaginate } from '../atoms/graphql/use-graphql-paginate';

export interface RelationFilterSourceConfig {
  /** GraphQL list config of the target aggregate. */
  readonly listConfig: UseAsyncSearchListConfig<never>['listConfig'];
  /** Searchable column ids of the target — typically `getSearchableColumnIds(targetColumns)`. */
  readonly searchColumns: string[];
  /** The target's `front.displayField` template; it labels the options, the chips and the restore. */
  readonly displayFieldTemplate: string;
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
  });
  const byIds = useGraphqlPaginate<T>(
    config.listConfig.queryPagination,
    config.listConfig.paginationKey,
  );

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

  async function findByIds(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const data = await firstValueFrom(
      byIds.paginate({ query: { where: { id: { in: [...ids] } }, limit: ids.length } }),
    );
    remember(data.rows.map(toOption));
    return new Set(data.rows.map((row) => row.id));
  }

  return {
    options,
    loading: list.loading,
    labels: labels.asReadonly(),
    onSearch: (term) => void onSearch(term),
    onLoadMore: () => void onLoadMore(),
    findByIds,
  };
}
