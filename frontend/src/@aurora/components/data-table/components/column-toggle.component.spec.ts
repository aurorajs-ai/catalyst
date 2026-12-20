import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { ColumnVisibilityState } from '@tanstack/angular-table';
import { Subject, of } from 'rxjs';
import { useTableColumnVisibility } from '../../../composables/atoms/data-table/use-table-column-visibility';
import { useDataTable } from '../../../composables/presets/use-data-table';
import type { AuroraTable } from '../lib/table-engine';
import { DataTableLayoutStore, type ColumnLayout } from '../services/data-table-layout-store';
import { SessionStorageDataTableLayoutStore } from '../services/session-storage-data-table-layout-store';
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
  store: DataTableLayoutStore = new SessionStorageDataTableLayoutStore(),
  declared: { columns?: DataTableColumnDef<Row>[]; visibility?: ColumnVisibilityState } = {},
) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [
      { provide: Router, useValue: router },
      { provide: DataTableLayoutStore, useValue: store },
    ],
  });
  TestBed.overrideComponent(ColumnToggle, { set: { imports: [], template: '' } });

  const table = TestBed.runInInjectionContext(
    () =>
      useDataTable<Row>({
        data: () => [],
        columns: declared.columns ?? TABLE_COLUMNS,
        columnVisibility: useTableColumnVisibility(declared.visibility),
      }).table,
  );
  const fixture = TestBed.createComponent(ColumnToggle<Row>);
  fixture.componentRef.setInput('table', table as AuroraTable<Row>);
  fixture.componentRef.setInput('columns', COLUMNS);
  fixture.componentRef.setInput('tableId', tableId);
  fixture.detectChanges();
  return { fixture, table, router };
}

function stored(key: string): unknown {
  const raw = sessionStorage.getItem(key);
  return raw === null ? null : JSON.parse(raw);
}

describe('ColumnToggle persistence key', () => {
  beforeEach(() => sessionStorage.clear());

  it('persists under au-data-table-state:<tableId>', () => {
    const { fixture, table } = mount('iam.tag.list');

    table.setColumnVisibility({ b: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { b: false } });
  });

  it('restores the entry stored under the tableId key', () => {
    sessionStorage.setItem(KEY, JSON.stringify(PERSISTED_B_HIDDEN));

    const { table } = mount('iam.tag.list');

    expect(table.atoms.columnVisibility.get()).toEqual({ b: false });
    expect(table.atoms.columnOrder.get()).toEqual(['b', 'a']);
  });

  it('does not change the key when router.url or the query string change', () => {
    const router = { url: '/iam/tag?sort=-name' };
    const { fixture, table } = mount('iam.tag.list', router);

    router.url = '/iam/tag/5?page=3';
    table.setColumnVisibility({ b: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { b: false } });
    expect(Object.keys(sessionStorage)).toEqual([KEY]);
  });

  it('keeps two tableIds independent', () => {
    sessionStorage.setItem(OTHER_KEY, JSON.stringify(PERSISTED_B_HIDDEN));

    const { fixture, table } = mount('iam.tag.list');
    expect(table.atoms.columnVisibility.get()).toEqual({});

    table.setColumnVisibility({ a: false });
    fixture.detectChanges();

    expect(stored(KEY)).toMatchObject({ columnVisibility: { a: false } });
    expect(stored(OTHER_KEY)).toEqual(PERSISTED_B_HIDDEN);
  });

  it('ignores an entry under the old url-based key and applies the declared defaults', () => {
    sessionStorage.setItem(
      'au-data-table-state:/iam/tag:iam.tag.list',
      JSON.stringify(PERSISTED_B_HIDDEN),
    );

    const { table } = mount('iam.tag.list');

    expect(table.atoms.columnVisibility.get()).toEqual({});
    expect(table.atoms.columnOrder.get()).toEqual([]);
  });

  it('removes the entry of the current key on reset and restores the defaults', () => {
    sessionStorage.setItem(KEY, JSON.stringify(PERSISTED_B_HIDDEN));
    sessionStorage.setItem(OTHER_KEY, JSON.stringify(PERSISTED_B_HIDDEN));
    const { fixture, table } = mount('iam.tag.list');

    (fixture.componentInstance as unknown as { reset(): void }).reset();

    expect(sessionStorage.getItem(KEY)).toBeNull();
    expect(stored(OTHER_KEY)).toEqual(PERSISTED_B_HIDDEN);

    fixture.detectChanges();
    expect(table.atoms.columnVisibility.get()).toEqual({});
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
  beforeEach(() => sessionStorage.clear());

  it('restores a layout loaded through the port', () => {
    const store = fakeStore(() => of(LOADED));

    const { table } = mount('iam.tag.list', undefined, store);

    expect(store.load).toHaveBeenCalledWith('iam.tag.list');
    expect(table.atoms.columnVisibility.get()).toEqual({ b: false });
    expect(table.atoms.columnOrder.get()).toEqual(['b', 'a']);
  });

  it('applies the declared defaults first and a late layout on arrival', () => {
    const arrival = new Subject<ColumnLayout | null>();
    const store = fakeStore(() => arrival);
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    expect(table.atoms.columnVisibility.get()).toEqual({});

    arrival.next(LOADED);
    fixture.detectChanges();

    expect(table.atoms.columnVisibility.get()).toEqual({ b: false });
    expect(table.atoms.columnOrder.get()).toEqual(['b', 'a']);
  });

  it('does not save before the port has emitted, so a late layout is not overwritten', () => {
    const arrival = new Subject<ColumnLayout | null>();
    const store = fakeStore(() => arrival);
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    table.setColumnPinning({ start: ['a'], end: [] });
    fixture.detectChanges();
    expect(store.save).not.toHaveBeenCalled();

    arrival.next(LOADED);
    fixture.detectChanges();

    expect(store.save).not.toHaveBeenCalled();
    expect(table.atoms.columnVisibility.get()).toEqual({ b: false });
    expect(table.atoms.columnOrder.get()).toEqual(['b', 'a']);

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

    expect(table.atoms.columnVisibility.get()).toEqual({});
  });

  it('persists every change through the port, not through sessionStorage', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    table.setColumnVisibility({ a: false });
    fixture.detectChanges();

    expect(store.save).toHaveBeenLastCalledWith(
      'iam.tag.list',
      expect.objectContaining({ columnVisibility: { a: false } }),
    );
    expect(Object.keys(sessionStorage)).toEqual([]);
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
    expect(table.atoms.columnVisibility.get()).toEqual({});
  });
});

describe('ColumnToggle apply API', () => {
  // `a` is declared sticky (a hard lock) and `d` is declared hidden.
  const DECLARED_COLUMNS: DataTableColumnDef<Row>[] = [
    { id: 'a', accessorKey: 'a', sticky: 'left' },
    { id: 'b', accessorKey: 'b' },
    { id: 'c', accessorKey: 'a' },
    { id: 'd', accessorKey: 'b' },
  ];
  const DECLARED_VISIBILITY: ColumnVisibilityState = { d: false };

  function mountDeclared(store: DataTableLayoutStore = fakeStore(() => of(null))) {
    return mount('iam.tag.list', undefined, store, {
      columns: DECLARED_COLUMNS,
      visibility: DECLARED_VISIBILITY,
    });
  }

  function layout(overrides: Partial<ColumnLayout> = {}): ColumnLayout {
    return {
      columnPinning: { left: [], right: [] },
      columnVisibility: {},
      columnOrder: [],
      ...overrides,
    };
  }

  beforeEach(() => sessionStorage.clear());

  it('declaredLayout returns the declared pinning, visibility and order', () => {
    const { fixture } = mountDeclared();

    expect(fixture.componentInstance.declaredLayout()).toEqual({
      columnPinning: { left: ['a'], right: [] },
      columnVisibility: { d: false },
      columnOrder: ['a', 'b', 'c', 'd'],
    });
  });

  it('declaredLayout does not follow later changes of the table', () => {
    const { fixture, table } = mountDeclared();

    table.setColumnVisibility({ b: false });
    table.setColumnPinning({ start: ['a', 'b'], end: [] });
    fixture.detectChanges();

    expect(fixture.componentInstance.declaredLayout()).toMatchObject({
      columnPinning: { left: ['a'], right: [] },
      columnVisibility: { d: false },
    });
  });

  it('applyLayout applies pinning, visibility and order and returns no dropped id', () => {
    const { fixture, table } = mountDeclared();

    const dropped = fixture.componentInstance.applyLayout(
      layout({
        columnPinning: { left: ['a', 'b'], right: [] },
        columnVisibility: { c: false },
        columnOrder: ['c', 'b', 'a', 'd'],
      }),
    );

    TestBed.tick();
    expect(dropped).toEqual([]);
    expect(table.atoms.columnPinning.get()).toEqual({ start: ['a', 'b'], end: [] });
    expect(table.atoms.columnVisibility.get()).toEqual({ d: false, c: false });
    expect(table.atoms.columnOrder.get()).toEqual(['c', 'b', 'a', 'd']);
  });

  it('applyLayout drops the ids the table does not have and returns them once each', () => {
    const { fixture, table } = mountDeclared();

    const dropped = fixture.componentInstance.applyLayout(
      layout({
        columnPinning: { left: ['a', 'ghost'], right: [] },
        columnVisibility: { c: false, ghost: false, phantom: true },
        columnOrder: ['ghost', 'c', 'a'],
      }),
    );

    TestBed.tick();
    expect(dropped).toEqual(['ghost', 'phantom']);
    expect(table.atoms.columnPinning.get()).toEqual({ start: ['a'], end: [] });
    expect(table.atoms.columnVisibility.get()).toEqual({ d: false, c: false });
    expect(table.atoms.columnOrder.get()).toEqual(['c', 'a']);
  });

  it('applyLayout keeps a declared sticky column pinned when the layout leaves it unpinned', () => {
    const { fixture, table } = mountDeclared();

    fixture.componentInstance.applyLayout(
      layout({ columnPinning: { left: ['b'], right: [] }, columnOrder: ['b', 'a', 'c', 'd'] }),
    );

    TestBed.tick();
    expect(table.atoms.columnPinning.get().start).toEqual(['a', 'b']);
  });

  it('applyLayout keeps the declared visibility of a column the layout omits', () => {
    const { fixture, table } = mountDeclared();

    fixture.componentInstance.applyLayout(layout({ columnVisibility: { b: false } }));

    TestBed.tick();
    expect(table.atoms.columnVisibility.get()).toEqual({ d: false, b: false });
  });

  it('applyLayout lets the layout override a declared visibility it names', () => {
    const { fixture, table } = mountDeclared();

    fixture.componentInstance.applyLayout(layout({ columnVisibility: { d: true } }));

    TestBed.tick();
    expect(table.atoms.columnVisibility.get()).toEqual({ d: true });
  });

  it('persists the applied layout through the layout store', () => {
    const store = fakeStore(() => of(null));
    const { fixture } = mountDeclared(store);

    fixture.componentInstance.applyLayout(
      layout({ columnVisibility: { c: false }, columnOrder: ['c', 'b', 'a', 'd'] }),
    );
    fixture.detectChanges();

    expect(store.save).toHaveBeenLastCalledWith(
      'iam.tag.list',
      expect.objectContaining({
        columnVisibility: { d: false, c: false },
        columnOrder: ['c', 'b', 'a', 'd'],
      }),
    );
  });

  it('reset is callable from outside and restores the declared layout', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mountDeclared(store);
    fixture.componentInstance.applyLayout(layout({ columnVisibility: { c: false } }));
    fixture.detectChanges();

    fixture.componentInstance.reset();
    fixture.detectChanges();

    TestBed.tick();
    expect(store.clear).toHaveBeenCalledWith('iam.tag.list');
    expect(table.atoms.columnVisibility.get()).toEqual({ d: false });
    expect(table.atoms.columnPinning.get()).toEqual({ start: ['a'], end: [] });
  });
});

describe('ColumnToggle pinning vocabulary', () => {
  beforeEach(() => sessionStorage.clear());

  it('applies a stored layout that pins under left as the start region', () => {
    const store = fakeStore(() =>
      of({
        columnPinning: { left: ['b'] },
        columnVisibility: {},
        columnOrder: [],
      }),
    );

    const { table } = mount('iam.tag.list', undefined, store);

    expect(table.atoms.columnPinning.get()).toEqual({ start: ['b'], end: [] });
    expect(table.getColumn('b')?.getIsPinned()).toBe('start');
  });

  it('applyLayout pins a left column to the start region', () => {
    const { fixture, table } = mount(
      'iam.tag.list',
      undefined,
      fakeStore(() => of(null)),
    );

    fixture.componentInstance.applyLayout({
      columnPinning: { left: ['a'], right: ['b'] },
      columnVisibility: {},
      columnOrder: [],
    });

    TestBed.tick();
    expect(table.atoms.columnPinning.get()).toEqual({ start: ['a'], end: ['b'] });
  });

  it('saves a layout whose pinning has only left and right keys', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mount('iam.tag.list', undefined, store);

    table.getColumn('a')?.pin('start');
    fixture.detectChanges();

    const saved = store.save.mock.lastCall?.[1] as ColumnLayout;
    expect(saved.columnPinning).toEqual({ left: ['a'], right: [] });
    expect(Object.keys(saved.columnPinning).sort()).toEqual(['left', 'right']);
  });

  it('exposes the declared layout with left and right keys', () => {
    const { fixture } = mount(
      'iam.tag.list',
      undefined,
      fakeStore(() => of(null)),
      {
        columns: [
          { id: 'a', accessorKey: 'a', sticky: 'right' },
          { id: 'b', accessorKey: 'b' },
        ],
      },
    );

    expect(fixture.componentInstance.declaredLayout().columnPinning).toEqual({
      left: [],
      right: ['a'],
    });
  });
});

describe('ColumnToggle toggleSticky', () => {
  beforeEach(() => sessionStorage.clear());

  function toggleSticky(fixture: { componentInstance: ColumnToggle<Row> }, key: string): void {
    // The lock icon of the template calls this protected method.
    fixture.componentInstance['toggleSticky'](key);
  }

  it('pins a previously unpinned column to the start region and saves it under left', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mount('iam.tag.list', undefined, store);
    expect(table.getColumn('a')?.getIsPinned()).toBe(false);

    toggleSticky(fixture, 'a');
    fixture.detectChanges();

    expect(table.getColumn('a')?.getIsPinned()).toBe('start');
    expect((store.save.mock.lastCall?.[1] as ColumnLayout).columnPinning).toEqual({
      left: ['a'],
      right: [],
    });
  });

  it('unpins a column the user pinned (soft lock) and drops it from the saved layout', () => {
    const store = fakeStore(() => of(null));
    const { fixture, table } = mount('iam.tag.list', undefined, store);
    toggleSticky(fixture, 'a');
    fixture.detectChanges();

    toggleSticky(fixture, 'a');
    fixture.detectChanges();

    expect(table.getColumn('a')?.getIsPinned()).toBe(false);
    expect((store.save.mock.lastCall?.[1] as ColumnLayout).columnPinning).toEqual({
      left: [],
      right: [],
    });
  });

  it('leaves a column that declares sticky pinned (hard lock)', () => {
    const { fixture, table } = mount(
      'iam.tag.list',
      undefined,
      fakeStore(() => of(null)),
      {
        columns: [
          { id: 'a', accessorKey: 'a', sticky: 'left' },
          { id: 'b', accessorKey: 'b' },
        ],
      },
    );

    toggleSticky(fixture, 'a');
    fixture.detectChanges();

    expect(table.getColumn('a')?.getIsPinned()).toBe('start');
  });
});
