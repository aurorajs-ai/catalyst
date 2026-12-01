import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import type { Table } from '@tanstack/angular-table';
import { Subject, of } from 'rxjs';
import { useDataTable } from '../../../composables/presets/use-data-table';
import { DataTableLayoutStore, type ColumnLayout } from '../services/data-table-layout-store';
import { LocalStorageDataTableLayoutStore } from '../services/local-storage-data-table-layout-store';
import type { DataTableColumnDef, LabeledColumn } from '../types';
import { ColumnToggle } from './column-toggle.component';

interface Row {
  a: string;
  b: string;
}

const COLUMNS: LabeledColumn[] = [
  { key: 'a', label: 'A' },
  { key: 'b', label: 'B' },
];

const TABLE_COLUMNS: DataTableColumnDef<Row>[] = [
  { id: 'a', accessorKey: 'a' },
  { id: 'b', accessorKey: 'b' },
];

const KEY = 'au-data-table-state:iam.tag.list';
const OTHER_KEY = 'au-data-table-state:iam.role.list';

const PERSISTED_B_HIDDEN = {
  columnPinning: { left: [], right: [] },
  columnVisibility: { b: false },
  columnOrder: ['b', 'a'],
};

/** Same strategy as the other data-table component specs: the Spartan template is stripped. */
function mount(
  tableId: string,
  router = { url: '/iam/tag' },
  store: DataTableLayoutStore = new LocalStorageDataTableLayoutStore(),
) {
  TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: router },
      { provide: DataTableLayoutStore, useValue: store },
    ],
  });
  TestBed.overrideComponent(ColumnToggle, { set: { imports: [], template: '' } });

  const table = TestBed.runInInjectionContext(
    () => useDataTable<Row>({ data: () => [], columns: TABLE_COLUMNS }).table,
  );
  const fixture = TestBed.createComponent(ColumnToggle<Row>);
  fixture.componentRef.setInput('table', table as Table<Row>);
  fixture.componentRef.setInput('columns', COLUMNS);
  fixture.componentRef.setInput('tableId', tableId);
  fixture.detectChanges();
  return { fixture, table, router };
}

function stored(key: string): unknown {
  const raw = localStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

describe('ColumnToggle persistence key', () => {
  beforeEach(() => localStorage.clear());

  it('persists under au-data-table-state:<tableId>', () => {
    const { fixture, table } = mount('iam.tag.list');

    table.setColumnVisibility({ b: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { b: false } });
  });

  it('restores the entry stored under the tableId key', () => {
    localStorage.setItem(KEY, JSON.stringify(PERSISTED_B_HIDDEN));

    const { table } = mount('iam.tag.list');

    expect(table.getState().columnVisibility).toEqual({ b: false });
    expect(table.getState().columnOrder).toEqual(['b', 'a']);
  });

  it('does not change the key when router.url or the query string change', () => {
    const router = { url: '/iam/tag?sort=-name' };
    const { fixture, table } = mount('iam.tag.list', router);

    router.url = '/iam/tag/5?page=3';
    table.setColumnVisibility({ b: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { b: false } });
    expect(Object.keys(localStorage)).toEqual([KEY]);
  });

  it('keeps two tableIds independent', () => {
    localStorage.setItem(OTHER_KEY, JSON.stringify(PERSISTED_B_HIDDEN));

    const { fixture, table } = mount('iam.tag.list');
    expect(table.getState().columnVisibility).toEqual({});

    table.setColumnVisibility({ a: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { a: false } });
    expect(stored(OTHER_KEY)).toEqual(PERSISTED_B_HIDDEN);
  });

  it('ignores an entry under the old url-based key and applies the declared defaults', () => {
    localStorage.setItem(
      'au-data-table-state:/iam/tag:iam.tag.list',
      JSON.stringify(PERSISTED_B_HIDDEN),
    );

    const { table } = mount('iam.tag.list');

    expect(table.getState().columnVisibility).toEqual({});
    expect(table.getState().columnOrder).toEqual([]);
  });

  it('removes the entry of the current key on reset and restores the defaults', () => {
    localStorage.setItem(KEY, JSON.stringify(PERSISTED_B_HIDDEN));
    localStorage.setItem(OTHER_KEY, JSON.stringify(PERSISTED_B_HIDDEN));
    const { fixture, table } = mount('iam.tag.list');

    (fixture.componentInstance as unknown as { reset(): void }).reset();

    expect(localStorage.getItem(KEY)).toBeNull();
    expect(stored(OTHER_KEY)).toEqual(PERSISTED_B_HIDDEN);

    fixture.detectChanges();
    expect(table.getState().columnVisibility).toEqual({});
  });
});

const LOADED: ColumnLayout = {
  columnPinning: { left: [], right: [] },
  columnVisibility: { b: false },
  columnOrder: ['b', 'a'],
};

function fakeStore(load: DataTableLayoutStore['load']) {
  return { load: vi.fn(load), save: vi.fn(), clear: vi.fn() };
}

describe('ColumnToggle through the layout store port', () => {
  beforeEach(() => localStorage.clear());

  it('restores a layout loaded through the port', () => {
    const store = fakeStore(() => of(LOADED));

    const { table } = mount('iam.tag.list', undefined, store);

    expect(store.load).toHaveBeenCalledWith('iam.tag.list');
    expect(table.getState().columnVisibility).toEqual({ b: false });
    expect(table.getState().columnOrder).toEqual(['b', 'a']);
  });

  it('applies the declared defaults first and a late layout on arrival', () => {
    const arrival = new Subject<ColumnLayout | null>();
    const store = fakeStore(() => arrival);
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    expect(table.getState().columnVisibility).toEqual({});

    arrival.next(LOADED);
    fixture.detectChanges();

    expect(table.getState().columnVisibility).toEqual({ b: false });
    expect(table.getState().columnOrder).toEqual(['b', 'a']);
  });

  it('does not save before the port has emitted, so a late layout is not overwritten', () => {
    const arrival = new Subject<ColumnLayout | null>();
    const store = fakeStore(() => arrival);
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    table.setColumnPinning({ left: ['a'], right: [] });
    fixture.detectChanges();
    expect(store.save).not.toHaveBeenCalled();

    arrival.next(LOADED);
    fixture.detectChanges();

    expect(store.save).not.toHaveBeenCalled();
    expect(table.getState().columnVisibility).toEqual({ b: false });
    expect(table.getState().columnOrder).toEqual(['b', 'a']);

    table.setColumnVisibility({ a: false });
    fixture.detectChanges();
    expect(store.save).toHaveBeenCalledTimes(1);
  });

  it('keeps the declared defaults when the port has no layout', () => {
    const { table } = mount(
      'iam.tag.list',
      undefined,
      fakeStore(() => of(null)),
    );

    expect(table.getState().columnVisibility).toEqual({});
  });

  it('persists every change through the port, not through localStorage', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    table.setColumnVisibility({ a: false });
    fixture.detectChanges();

    expect(store.save).toHaveBeenLastCalledWith(
      'iam.tag.list',
      expect.objectContaining({ columnVisibility: { a: false } }),
    );
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it('does not save back the layout it has just loaded', () => {
    const store = fakeStore(() => of(LOADED));
    const { fixture } = mount('iam.tag.list', undefined, store);

    fixture.detectChanges();

    expect(store.save).not.toHaveBeenCalled();
  });

  it('calls clear on reset and does not save the defaults back', () => {
    const store = fakeStore(() => of(LOADED));
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    (fixture.componentInstance as unknown as { reset(): void }).reset();
    fixture.detectChanges();

    expect(store.clear).toHaveBeenCalledWith('iam.tag.list');
    expect(store.save).not.toHaveBeenCalled();
    expect(table.getState().columnVisibility).toEqual({});
  });
});
