/**
 * Contract tests for `usePaginatedDataTable`'s query composition in the
 * Aurora Query DSL (F4 port).
 *
 * Anti-theater strategy: every assertion deep-equals the EXACT canonical DSL
 * shape of the emitted `query`/`constraint` (bare `and`/`or` keys, order
 * `[{ field, dir }]`, `relations` node). A regression to the Sequelize wire
 * shape (`[Operator.and]`, `[['col','DIR']]`, `include` arrays) fails every
 * test here. The `paginate` spy is typed against `QueryStatement`, so
 * the composable's fetch-input type is anchored at compile time too.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import type {
  DataTableColumnDef,
  DataTableData,
  TableWorkingState,
} from '../../components/data-table/types';
import type { QueryStatement } from '../../query-dsl';
import { usePaginatedDataTable, type PaginatedDataTableConfig } from './use-paginated-data-table';

interface Row {
  id: string;
  name: string;
}

interface CapturedFetch {
  query: QueryStatement;
  constraint?: QueryStatement;
}

function makePaginateSpy() {
  const calls: CapturedFetch[] = [];
  const paginate = (input: CapturedFetch) => {
    calls.push(input);
    return of<DataTableData<Row>>({ count: 0, total: 0, rows: [] });
  };
  return { calls, paginate };
}

const columns: DataTableColumnDef<Row>[] = [
  { id: 'name', accessorKey: 'name', label: 'Name', sortable: true, searchable: true },
  {
    id: 'role.name',
    accessorKey: 'role.name',
    label: 'Role',
    relation: { association: 'role' },
    searchable: true,
  },
];

function setup(overrides?: Partial<PaginatedDataTableConfig<Row>>) {
  const spy = makePaginateSpy();
  const table = TestBed.runInInjectionContext(() =>
    usePaginatedDataTable<Row>({
      paginate: spy.paginate,
      columns,
      searchableColumnIds: ['name', 'role.name'],
      relations: () => ({ role: true }),
      ...overrides,
    }),
  );
  return { spy, table };
}

/** Waits for the fire-and-forget `void refetch()` promises to settle. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('usePaginatedDataTable — DSL query composition', () => {
  it('emits the canonical baseline statement on refetch (order, relations, paging)', async () => {
    const { spy, table } = setup();

    await table.refetch();

    expect(spy.calls).toHaveLength(1);
    expect(spy.calls[0].query).toEqual({
      where: undefined,
      order: [{ field: 'rowId', dir: 'desc' }],
      offset: 0,
      limit: 10,
      relations: { role: true },
    });
    // Constraint mirrors where+relations so the total reflects the filtered count.
    expect(spy.calls[0].constraint).toEqual({ where: undefined, relations: { role: true } });
  });

  it('composes the search where with bare or/iLike and nested relation objects', async () => {
    const { spy, table } = setup();

    table.setSearch('tag');
    await settle();

    expect(spy.calls).toHaveLength(1);
    expect(spy.calls[0].query.where).toEqual({
      or: [{ name: { iLike: '%tag%' } }, { role: { name: { iLike: '%tag%' } } }],
    });
  });

  it('combines search and filters with a bare and', async () => {
    const { spy, table } = setup();

    table.setSearch('tag');
    await settle();
    table.setFilters([{ column: 'name', columnLabel: 'Name', operator: 'equals', value: 'X' }]);
    await settle();

    const lastCall = spy.calls[spy.calls.length - 1];
    expect(lastCall.query.where).toEqual({
      and: [
        { or: [{ name: { iLike: '%tag%' } }, { role: { name: { iLike: '%tag%' } } }] },
        { name: { eq: 'X' } },
      ],
    });
  });

  it('ANDs the external constraint with the user where and mirrors it in constraint', async () => {
    const { spy, table } = setup({ constraint: () => ({ isActive: { eq: true } }) });

    table.setSearch('tag');
    await settle();

    const lastCall = spy.calls[spy.calls.length - 1];
    const expectedWhere = {
      and: [
        { isActive: { eq: true } },
        { or: [{ name: { iLike: '%tag%' } }, { role: { name: { iLike: '%tag%' } } }] },
      ],
    };
    expect(lastCall.query.where).toEqual(expectedWhere);
    expect(lastCall.constraint).toEqual({ where: expectedWhere, relations: { role: true } });
  });

  it('resets the page index before refetching on search and filter changes', async () => {
    const { spy, table } = setup();

    // Move off the first page, then search: the refetch must go back to offset 0.
    table.table.setPageIndex(2);
    await settle();
    table.setSearch('tag');
    await settle();

    const lastCall = spy.calls[spy.calls.length - 1];
    expect(lastCall.query.offset).toBe(0);
    expect(table.state().pagination.pageIndex).toBe(0);
  });

  it('maps sorted columns to dot-path order entries with the rowId fallback', async () => {
    const { spy, table } = setup();

    table.table.setSorting([{ id: 'role.name', desc: true }]);
    await settle();

    const lastCall = spy.calls[spy.calls.length - 1];
    expect(lastCall.query.order).toEqual([
      { field: 'role.name', dir: 'desc' },
      { field: 'rowId', dir: 'desc' },
    ]);
  });

  it('omits relations and constraint when nothing declares them', async () => {
    const { spy, table } = setup({ relations: () => undefined });

    await table.refetch();

    expect(spy.calls[0].query).toEqual({
      where: undefined,
      order: [{ field: 'rowId', dir: 'desc' }],
      offset: 0,
      limit: 10,
      relations: undefined,
    });
    expect(spy.calls[0].constraint).toBeUndefined();
  });

  describe('synthetic custom-field columns (task 6.11 widening)', () => {
    it('accepts searchableColumnIds as a function re-evaluated on every fetch (not just a static array)', async () => {
      let definitionsLoaded = false;
      const { spy, table } = setup({
        searchableColumnIds: () =>
          definitionsLoaded
            ? ['name', { kind: 'customField', definitionId: 'def-1', type: 'text' }]
            : ['name'],
      });

      table.setSearch('tag');
      await settle();
      expect(spy.calls[spy.calls.length - 1].query.where).toEqual({
        or: [{ name: { iLike: '%tag%' } }],
      });

      definitionsLoaded = true;
      table.setSearch('tag2');
      await settle();
      expect(spy.calls[spy.calls.length - 1].query.where).toEqual({
        or: [
          { name: { iLike: '%tag2%' } },
          {
            customFieldValues: {
              and: [{ definitionId: { eq: 'def-1' } }, { valueText: { iLike: '%tag2%' } }],
            },
          },
        ],
      });
    });

    it('applies resolveFilter to translate a raw ColumnFilter into a CustomFieldFilter before buildFilterWhere', async () => {
      const { spy, table } = setup({
        resolveFilter: (filter) =>
          filter.column === 'customField.def-1'
            ? {
                kind: 'customField',
                definitionId: 'def-1',
                valueColumn: 'valueOptionId',
                condition: { eq: 'opt-1' },
              }
            : filter,
      });

      table.setFilters([
        {
          column: 'customField.def-1',
          columnLabel: 'Contact',
          operator: 'contains',
          value: 'mail',
        },
      ]);
      await settle();

      expect(spy.calls[spy.calls.length - 1].query.where).toEqual({
        customFieldValues: {
          and: [{ definitionId: { eq: 'def-1' } }, { valueOptionId: { eq: 'opt-1' } }],
        },
      });
    });

    it('drops a filter resolveFilter returns undefined for, instead of an always-false condition', async () => {
      const { spy, table } = setup({ resolveFilter: () => undefined });

      table.setFilters([
        {
          column: 'customField.def-1',
          columnLabel: 'Contact',
          operator: 'contains',
          value: 'nope',
        },
      ]);
      await settle();

      expect(spy.calls[spy.calls.length - 1].query.where).toBeUndefined();
    });
  });
});

describe('usePaginatedDataTable — working state', () => {
  const initialState: TableWorkingState = {
    search: 'acme',
    sort: { id: 'name', desc: true },
    page: 2,
    size: 25,
    filter: { and: [{ c: 'name', o: 'equals', v: 'X' }] },
  };

  it('reflects initialState in the atoms before any fetch', () => {
    const { spy, table } = setup({ initialState });

    expect(spy.calls).toHaveLength(0);
    expect(table.search.value()).toBe('acme');
    expect(table.state().sorting).toEqual([{ id: 'name', desc: true }]);
    expect(table.state().pagination).toEqual({ pageIndex: 2, pageSize: 25 });
    expect(table.filters.value()).toEqual([
      { column: 'name', columnLabel: 'Name', operator: 'equals', value: 'X' },
    ]);
  });

  it('sends the initial state in the first fetch', async () => {
    const { spy, table } = setup({ initialState });

    await table.refetch();

    expect(spy.calls).toHaveLength(1);
    expect(spy.calls[0].query.offset).toBe(50);
    expect(spy.calls[0].query.limit).toBe(25);
    expect(spy.calls[0].query.order).toEqual([
      { field: 'name', dir: 'desc' },
      { field: 'rowId', dir: 'desc' },
    ]);
    expect(spy.calls[0].query.where).toEqual({
      and: [
        { or: [{ name: { iLike: '%acme%' } }, { role: { name: { iLike: '%acme%' } } }] },
        { name: { eq: 'X' } },
      ],
    });
  });

  it('exposes the default working state when no initialState is given', () => {
    const { table } = setup();

    expect(table.workingState()).toEqual({
      search: '',
      sort: null,
      page: 0,
      size: 10,
      filter: null,
    });
  });

  it('emits the current working state after each setter', async () => {
    const { table } = setup();

    table.setSearch('beta');
    await settle();
    expect(table.workingState().search).toBe('beta');

    table.setFilters([{ column: 'name', columnLabel: 'Name', operator: 'contains', value: 'x' }]);
    await settle();
    expect(table.workingState().filter).toEqual({ and: [{ c: 'name', o: 'contains', v: 'x' }] });

    table.setSort({ id: 'name', desc: false });
    await settle();
    expect(table.workingState().sort).toEqual({ id: 'name', desc: false });

    table.setPage(3);
    await settle();
    expect(table.workingState().page).toBe(3);
  });

  it('setSort resets the page and refetches; setSort(null) clears the sort', async () => {
    const { spy, table } = setup({ initialState });

    table.setSort({ id: 'name', desc: false });
    await settle();

    expect(spy.calls).toHaveLength(1);
    expect(spy.calls[0].query.offset).toBe(0);
    expect(spy.calls[0].query.order?.[0]).toEqual({ field: 'name', dir: 'asc' });

    table.setSort(null);
    await settle();
    expect(table.workingState().sort).toBeNull();
    expect(spy.calls[1].query.order).toEqual([{ field: 'rowId', dir: 'desc' }]);
  });

  it('setPage keeps the other state and refetches that page', async () => {
    const { spy, table } = setup({ initialState });

    table.setPage(4);
    await settle();

    expect(spy.calls).toHaveLength(1);
    expect(spy.calls[0].query.offset).toBe(100);
    expect(spy.calls[0].query.limit).toBe(25);
    expect(table.workingState().search).toBe('acme');
  });

  it('search and filter changes still reset to page 0', async () => {
    const { table } = setup({ initialState });

    table.setSearch('other');
    await settle();
    expect(table.workingState().page).toBe(0);

    table.setPage(2);
    await settle();
    table.setFilters([]);
    await settle();
    expect(table.workingState().page).toBe(0);
    expect(table.workingState().filter).toBeNull();
  });

  it('hydrate sets the atoms without resetting the page and without fetching', async () => {
    const { spy, table } = setup();

    table.hydrate(initialState);
    await settle();

    expect(spy.calls).toHaveLength(0);
    expect(table.workingState()).toEqual(initialState);
    expect(table.state().pagination).toEqual({ pageIndex: 2, pageSize: 25 });
  });

  it('hydrate with a null filter and null sort clears them', () => {
    const { table } = setup({ initialState });

    table.hydrate({ ...initialState, sort: null, filter: null });

    expect(table.filters.value()).toEqual([]);
    expect(table.state().sorting).toEqual([]);
  });

  it('never navigates: search, sort, page, filter and hydrate leave the router alone', async () => {
    const router = { navigate: vi.fn(), navigateByUrl: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: Router, useValue: router }] });
    const before = window.location.href;
    const { table } = setup({ initialState });

    table.setSearch('x');
    table.setPage(1);
    table.setSort({ id: 'name', desc: true });
    table.filters.set([{ column: 'name', columnLabel: 'Name', operator: 'contains', value: 'a' }]);
    table.hydrate(initialState);
    await settle();

    expect(router.navigate).not.toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
    expect(window.location.href).toBe(before);
  });
});
