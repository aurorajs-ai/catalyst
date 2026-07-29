/**
 * Contract tests for `useAsyncSearchList`'s option queries in the Aurora
 * Query DSL (F4 port).
 *
 * The composable owns no query logic of its own — it inherits the ported
 * `buildSearchWhere` / `buildSortOrder` builders. These tests pin that
 * inheritance at the Apollo boundary: the emitted `where` uses bare operator
 * keys and the `order` uses `[{ field, dir }]`. The `hasMore`/offset
 * pagination heuristic is asserted unchanged.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { gql } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { useAsyncSearchList } from './use-async-search-list';

const PAGINATION_QUERY = gql`
  query IamPaginateTenants($query: JSON) {
    iamPaginateTenants(query: $query) {
      total
      count
      rows
    }
  }
`;

interface Option {
  id: string;
  name: string;
}

function makeRows(count: number, offset = 0): Option[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `id-${offset + index}`,
    name: `Option ${offset + index}`,
  }));
}

function setup(pages: Option[][], initial: Option[] = [], pageSize = 3) {
  const captured: { variables?: Record<string, unknown> }[] = [];
  let call = 0;
  const apolloMock = {
    query: (options: { variables?: Record<string, unknown> }) => {
      captured.push(options);
      const rows = pages[Math.min(call, pages.length - 1)] ?? [];
      call += 1;
      return of({
        data: { iamPaginateTenants: { total: 100, count: rows.length, rows } },
      });
    },
  };
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
  const list = TestBed.runInInjectionContext(() =>
    useAsyncSearchList<Option>({
      listConfig: {
        queryPagination: PAGINATION_QUERY,
        paginationKey: 'iamPaginateTenants',
      },
      searchColumns: ['name', 'tenant.name'],
      initial,
      pageSize,
    }),
  );
  return { list, captured };
}

describe('useAsyncSearchList — DSL query shapes', () => {
  it('onSearch builds the where via the ported buildSearchWhere and order via buildSortOrder', async () => {
    const { list, captured } = setup([makeRows(3)]);

    await list.onSearch('acme');

    expect(captured).toHaveLength(1);
    expect(captured[0].variables).toEqual({
      query: {
        where: {
          or: [{ name: { iLike: '%acme%' } }, { tenant: { name: { iLike: '%acme%' } } }],
        },
        offset: 0,
        limit: 3,
        order: [{ field: 'rowId', dir: 'desc' }],
      },
    });
    expect(list.options()).toHaveLength(3);
  });

  it('onSearch with an empty query omits the where entirely', async () => {
    const { list, captured } = setup([makeRows(2)]);

    await list.onSearch('');

    expect(captured[0].variables).toEqual({
      query: {
        where: undefined,
        offset: 0,
        limit: 3,
        order: [{ field: 'rowId', dir: 'desc' }],
      },
    });
    expect(list.hasMore()).toBe(false); // 2 rows < pageSize 3
  });

  it('onLoadMore appends the next offset page and keeps the DSL order shape', async () => {
    const { list, captured } = setup([makeRows(3), makeRows(3, 3)]);

    await list.onSearch('acme');
    await list.onLoadMore();

    expect(captured).toHaveLength(2);
    expect(captured[1].variables).toEqual({
      query: {
        where: {
          or: [{ name: { iLike: '%acme%' } }, { tenant: { name: { iLike: '%acme%' } } }],
        },
        offset: 3,
        limit: 3,
        order: [{ field: 'rowId', dir: 'desc' }],
      },
    });
    expect(list.options()).toHaveLength(6);
  });

  it('stops loading more when a page comes back short (hasMore heuristic unchanged)', async () => {
    const { list, captured } = setup([makeRows(2)]);

    await list.onSearch('acme');
    expect(list.hasMore()).toBe(false);

    await list.onLoadMore();
    expect(captured).toHaveLength(1); // no second fetch fired
  });
});
