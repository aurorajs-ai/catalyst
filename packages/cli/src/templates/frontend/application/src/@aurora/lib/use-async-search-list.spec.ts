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
import { of, Subject } from 'rxjs';
import type { RelationsBlock } from '../query-dsl';
import { useAsyncSearchList } from './use-async-search-list';

type QueryWhere = NonNullable<Parameters<typeof useAsyncSearchList>[0]['where']>;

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

function setup(
  pages: Option[][],
  initial: Option[] = [],
  pageSize = 3,
  where?: QueryWhere,
  relations?: RelationsBlock,
) {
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
      where,
      relations,
    }),
  );
  return { list, captured };
}

describe('useAsyncSearchList — fixed where', () => {
  const FIXED = { inboundProvider: { isNull: false } };

  it('sends the fixed where alone when there is no search text', async () => {
    const { list, captured } = setup([makeRows(2)], [], 3, FIXED);

    await list.onSearch('');

    expect(captured[0].variables).toEqual({
      query: { where: FIXED, offset: 0, limit: 3, order: [{ field: 'rowId', dir: 'desc' }] },
    });
  });

  it('ANDs the fixed where with the search where, on search and on load more', async () => {
    const { list, captured } = setup([makeRows(3), makeRows(3, 3)], [], 3, FIXED);
    const search = {
      or: [{ name: { iLike: '%acme%' } }, { tenant: { name: { iLike: '%acme%' } } }],
    };

    await list.onSearch('acme');
    await list.onLoadMore();

    for (const call of captured) {
      expect((call.variables?.['query'] as { where: unknown }).where).toEqual({
        and: [FIXED, search],
      });
    }
  });
});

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

  it('onLoadMore skips a row already among the options (a seeded linked record)', async () => {
    const linked = { id: 'id-4', name: 'Option 4' };
    const { list } = setup([makeRows(3, 3)], [linked, ...makeRows(3)]);

    await list.onLoadMore();

    expect(list.options().map((option) => option.id)).toEqual([
      'id-4',
      'id-0',
      'id-1',
      'id-2',
      'id-3',
      'id-5',
    ]);
  });

  it('stops loading more when a page comes back short (hasMore heuristic unchanged)', async () => {
    const { list, captured } = setup([makeRows(2)]);

    await list.onSearch('acme');
    expect(list.hasMore()).toBe(false);

    await list.onLoadMore();
    expect(captured).toHaveLength(1); // no second fetch fired
  });
});

describe('useAsyncSearchList — seed (the linked record of a record opened later)', () => {
  it('prepends a row that is not among the options', () => {
    const { list } = setup([], makeRows(3));

    list.seed({ id: 'id-9', name: 'Option 9' });

    expect(list.options().map((option) => option.id)).toEqual(['id-9', 'id-0', 'id-1', 'id-2']);
  });

  it('keeps the options as they are when the row is already among them', () => {
    const { list } = setup([], makeRows(3));

    list.seed({ id: 'id-1', name: 'Option 1' });

    expect(list.options().map((option) => option.id)).toEqual(['id-0', 'id-1', 'id-2']);
  });

  it('keeps the options as they are for a record with no linked value', () => {
    const { list } = setup([], makeRows(3));

    list.seed(null);
    list.seed(undefined);

    expect(list.options().map((option) => option.id)).toEqual(['id-0', 'id-1', 'id-2']);
  });

  it('a later page skips the seeded row', async () => {
    const { list } = setup([makeRows(3, 3)], makeRows(3));

    list.seed({ id: 'id-4', name: 'Option 4' });
    await list.onLoadMore();

    expect(list.options().map((option) => option.id)).toEqual([
      'id-4',
      'id-0',
      'id-1',
      'id-2',
      'id-3',
      'id-5',
    ]);
  });
});

describe('useAsyncSearchList — relations', () => {
  const RELATIONS = { tenant: true } as const;

  it('onSearch sends the configured relations with where, offset, limit and order', async () => {
    const { list, captured } = setup([makeRows(3)], [], 3, undefined, RELATIONS);

    await list.onSearch('acme');

    expect(captured[0].variables).toEqual({
      query: {
        where: {
          or: [{ name: { iLike: '%acme%' } }, { tenant: { name: { iLike: '%acme%' } } }],
        },
        relations: { tenant: true },
        offset: 0,
        limit: 3,
        order: [{ field: 'rowId', dir: 'desc' }],
      },
    });
  });

  it('onLoadMore sends the configured relations with the new offset', async () => {
    const { list, captured } = setup([makeRows(3), makeRows(3, 3)], [], 3, undefined, RELATIONS);

    await list.onSearch('acme');
    await list.onLoadMore();

    expect(captured).toHaveLength(2);
    expect((captured[1].variables?.['query'] as Record<string, unknown>)['relations']).toEqual({
      tenant: true,
    });
    expect((captured[1].variables?.['query'] as Record<string, unknown>)['offset']).toBe(3);
  });

  it('sends no relations key on search or load more when none is configured', async () => {
    const { list, captured } = setup([makeRows(3), makeRows(3, 3)]);

    await list.onSearch('acme');
    await list.onLoadMore();

    for (const call of captured) {
      expect(Object.keys(call.variables?.['query'] as object)).toEqual([
        'where',
        'offset',
        'limit',
        'order',
      ]);
    }
  });
});

/** Apollo mock whose every request stays pending until the test resolves it. */
function setupDeferred(initial: Option[] = [], pageSize = 3) {
  const requests: { variables: { query: { offset: number } }; response: Subject<unknown> }[] = [];
  const apolloMock = {
    query: (options: { variables: { query: { offset: number } } }) => {
      const response = new Subject<unknown>();
      requests.push({ variables: options.variables, response });
      return response;
    },
  };
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
  const list = TestBed.runInInjectionContext(() =>
    useAsyncSearchList<Option>({
      listConfig: { queryPagination: PAGINATION_QUERY, paginationKey: 'iamPaginateTenants' },
      searchColumns: ['name'],
      initial,
      pageSize,
    }),
  );
  const answer = (index: number, rows: Option[]) => {
    requests[index].response.next({
      data: { iamPaginateTenants: { total: 100, count: rows.length, rows } },
    });
    requests[index].response.complete();
  };
  return { list, requests, answer };
}

describe('useAsyncSearchList — overlapping requests (latest wins)', () => {
  it('keeps the rows of the LAST search when responses arrive out of order', async () => {
    const { list, answer } = setupDeferred();

    const first = list.onSearch('acme');
    const second = list.onSearch('');
    answer(1, makeRows(3, 100));
    answer(0, makeRows(3, 200));
    await Promise.all([first, second]);

    expect(list.options().map((o) => o.id)).toEqual(['id-100', 'id-101', 'id-102']);
  });

  it('discards a load-more that resolves after a new search and keeps the offset at 0', async () => {
    const { list, requests, answer } = setupDeferred(makeRows(3), 3);

    const more = list.onLoadMore();
    const search = list.onSearch('xyz');
    answer(1, makeRows(3, 100));
    answer(0, makeRows(3, 300));
    await Promise.all([more, search]);

    expect(list.options().map((o) => o.id)).toEqual(['id-100', 'id-101', 'id-102']);
    // the next load-more continues from the search's first page, not from the stale offset
    const next = list.onLoadMore();
    expect(requests[2].variables.query.offset).toBe(3);
    answer(2, []);
    await next;
  });

  it('stays loading while the current request is pending even if an older one finished', async () => {
    const { list, answer } = setupDeferred();

    const first = list.onSearch('a');
    const second = list.onSearch('ab');
    answer(0, makeRows(3));
    await first;

    expect(list.loading()).toBe(true);
    answer(1, makeRows(3, 10));
    await second;
    expect(list.loading()).toBe(false);
  });

  it('does not start a load-more while the current request is pending', async () => {
    const { list, requests } = setupDeferred(makeRows(3), 3);

    void list.onSearch('a');
    await list.onLoadMore();

    expect(requests).toHaveLength(1);
  });
});
