/**
 * Contract tests for `useRelationFilterSource`. They pin the Apollo boundary: the exact `query`
 * variable of the search, load-more and by-ids lookups, and the labels the filter UI reads.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { gql } from '@apollo/client/core';
import { Apollo } from 'apollo-angular';
import { of, throwError } from 'rxjs';
import { DEFAULT_PAGE_SIZE } from '../../components/data-table/types';
import type { RelationsBlock } from '../../query-dsl';
import { useRelationFilterSource } from './use-relation-filter-source';

const PAGINATION_QUERY = gql`
  query IamPaginateRoles($query: JSON) {
    iamPaginateRoles(query: $query) {
      total
      count
      rows
    }
  }
`;

interface Role {
  id: string;
  code: string;
  name: string;
}

const role = (n: number): Role => ({ id: `id-${n}`, code: `C${n}`, name: `Role ${n}` });
const fullPage = (): Role[] => Array.from({ length: DEFAULT_PAGE_SIZE }, (_, i) => role(i + 1));

function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function setup(options: {
  pages: Role[][];
  existing?: Role[];
  failLookup?: boolean;
  relations?: RelationsBlock;
  displayFieldTemplate?: string;
}) {
  const queries: Record<string, unknown>[] = [];
  const policies: unknown[] = [];
  let listCall = 0;
  const apolloMock = {
    query: (request: { variables?: { query?: Record<string, unknown> }; errorPolicy?: string }) => {
      const query = request.variables?.query ?? {};
      queries.push(query);
      const where = query['where'] as { id?: { in: string[] } } | undefined;
      if (where?.id?.in) {
        policies.push(request.errorPolicy);
        // Apollo rejects a response carrying errors only under `errorPolicy: 'none'`.
        if (options.failLookup && request.errorPolicy === 'none')
          return throwError(() => new Error('GraphQL error'));
      }
      let rows: Role[];
      if (where?.id?.in) {
        rows = (options.existing ?? []).filter((row) => where.id?.in.includes(row.id));
      } else {
        rows = options.pages[Math.min(listCall, options.pages.length - 1)] ?? [];
        listCall += 1;
      }
      return of({
        data: { iamPaginateRoles: { total: 100, count: rows.length, rows } },
      });
    },
  };
  TestBed.configureTestingModule({ providers: [{ provide: Apollo, useValue: apolloMock }] });
  const source = TestBed.runInInjectionContext(() =>
    useRelationFilterSource<Role>({
      listConfig: { queryPagination: PAGINATION_QUERY, paginationKey: 'iamPaginateRoles' },
      searchColumns: ['name'],
      displayFieldTemplate: options.displayFieldTemplate ?? '{code} - {name}',
      relations: options.relations,
    }),
  );
  return { source, queries, policies };
}

describe('useRelationFilterSource', () => {
  it('starts with no options and no labels', () => {
    const { source } = setup({ pages: [[]] });

    expect(source.options()).toEqual([]);
    expect(source.labels().size).toBe(0);
  });

  it('maps rows to options through the display field template', async () => {
    const { source } = setup({ pages: [[role(1), role(2)]] });

    source.onSearch('');
    await settle();

    expect(source.options()).toEqual([
      { value: 'id-1', label: 'C1 - Role 1' },
      { value: 'id-2', label: 'C2 - Role 2' },
    ]);
  });

  it('delegates onSearch to the list with a where built from the search columns', async () => {
    const { source, queries } = setup({ pages: [[role(1)]] });

    source.onSearch('adm');
    await settle();

    expect(queries).toHaveLength(1);
    expect(queries[0]['where']).toEqual({ or: [{ name: { iLike: '%adm%' } }] });
    expect(queries[0]['offset']).toBe(0);
    expect(queries[0]['limit']).toBe(DEFAULT_PAGE_SIZE);
  });

  it('delegates onLoadMore to the next page and appends its options', async () => {
    const { source, queries } = setup({
      pages: [fullPage(), [role(100)]],
    });

    source.onSearch('');
    await settle();
    source.onLoadMore();
    await settle();

    expect(queries[1]['offset']).toBe(DEFAULT_PAGE_SIZE);
    expect(source.options()).toHaveLength(DEFAULT_PAGE_SIZE + 1);
    expect(source.options()[DEFAULT_PAGE_SIZE]).toEqual({
      value: 'id-100',
      label: 'C100 - Role 100',
    });
  });

  it('keeps the label of every id seen in options even after a new search replaces them', async () => {
    const { source } = setup({ pages: [[role(1), role(2)], [role(3)]] });

    source.onSearch('');
    await settle();
    source.onSearch('3');
    await settle();

    expect(source.options().map((option) => option.value)).toEqual(['id-3']);
    expect([...source.labels().entries()]).toEqual([
      ['id-1', 'C1 - Role 1'],
      ['id-2', 'C2 - Role 2'],
      ['id-3', 'C3 - Role 3'],
    ]);
  });

  describe('loadFirstPage', () => {
    it('issues nothing when the source is constructed', async () => {
      const { queries } = setup({ pages: [[role(1)]] });
      await settle();

      expect(queries).toEqual([]);
    });

    it('loads the unfiltered first page once and fills the options', async () => {
      const { source, queries } = setup({ pages: [[role(1), role(2)]] });

      source.loadFirstPage();
      source.loadFirstPage();
      await settle();
      source.loadFirstPage();
      await settle();

      expect(queries).toHaveLength(1);
      expect(queries[0]['where']).toBeUndefined();
      expect(queries[0]['offset']).toBe(0);
      expect(queries[0]['limit']).toBe(DEFAULT_PAGE_SIZE);
      expect(source.options()).toHaveLength(2);
    });
  });

  describe('findByIds', () => {
    it('rejects when the lookup carries a GraphQL error', async () => {
      const { source, policies } = setup({ pages: [[]], failLookup: true });

      await expect(source.findByIds(['id-1'])).rejects.toThrow('GraphQL error');
      expect(policies).toEqual(['none']);
    });

    it('queries exactly where id in ids with limit = ids.length', async () => {
      const { source, queries } = setup({ pages: [[]], existing: [role(1), role(2)] });

      await source.findByIds(['id-1', 'id-2', 'id-9']);

      expect(queries).toEqual([{ where: { id: { in: ['id-1', 'id-2', 'id-9'] } }, limit: 3 }]);
    });

    it('resolves the ids that exist and caches their labels', async () => {
      const { source } = setup({ pages: [[]], existing: [role(1), role(2)] });

      const found = await source.findByIds(['id-1', 'id-9']);

      expect(found).toEqual(new Set(['id-1']));
      expect([...source.labels().entries()]).toEqual([['id-1', 'C1 - Role 1']]);
    });

    it('does not touch the options of the search list', async () => {
      const { source } = setup({ pages: [[]], existing: [role(1)] });

      await source.findByIds(['id-1']);

      expect(source.options()).toEqual([]);
    });
  });
});

describe('useRelationFilterSource — relations', () => {
  const RELATIONS = { tenant: true } as const;
  const withTenant = (n: number) => ({ ...role(n), tenant: { name: `Acme ${n}` } });

  it('sends the relations on search and on load more', async () => {
    const { source, queries } = setup({
      pages: [fullPage(), [role(100)]],
      relations: RELATIONS,
    });

    source.onSearch('');
    await settle();
    source.onLoadMore();
    await settle();

    expect(queries).toHaveLength(2);
    expect(queries[0]['relations']).toEqual({ tenant: true });
    expect(queries[1]['relations']).toEqual({ tenant: true });
  });

  it('sends the relations on the by-ids lookup, keeping where and limit', async () => {
    const { source, queries } = setup({
      pages: [[]],
      existing: [role(1)],
      relations: RELATIONS,
    });

    await source.findByIds(['id-1']);

    expect(queries).toEqual([
      { where: { id: { in: ['id-1'] } }, relations: { tenant: true }, limit: 1 },
    ]);
  });

  it('expands a dotted template into the chip label from the looked-up rows', async () => {
    const { source } = setup({
      pages: [[]],
      existing: [withTenant(1)],
      relations: RELATIONS,
      displayFieldTemplate: '{tenant.name} ({code})',
    });

    await source.findByIds(['id-1']);

    expect([...source.labels().entries()]).toEqual([['id-1', 'Acme 1 (C1)']]);
  });

  it('sends no relations key on search, load more or lookup when none is configured', async () => {
    const { source, queries } = setup({
      pages: [fullPage(), [role(100)]],
      existing: [role(1)],
    });

    source.onSearch('');
    await settle();
    source.onLoadMore();
    await settle();
    await source.findByIds(['id-1']);

    expect(queries).toHaveLength(3);
    for (const query of queries) expect(query).not.toHaveProperty('relations');
  });
});
