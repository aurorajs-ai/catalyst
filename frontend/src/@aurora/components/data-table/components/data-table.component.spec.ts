/**
 * Unit tests for DataTable utility methods.
 *
 * Strategy A (predicate tests): override the component to strip all Spartan/TanStack/DOM-heavy
 * imports so the component class can be instantiated in JSDOM without canvas crashes. Tests call
 * the protected methods directly via bracket notation.
 *
 * Strategy B (DOM render test): render the component with the REAL template against a minimal
 * fake Table<T>. The fake supplies only what the template reads; FlexRenderDirective and
 * Spartan directives are retained because they are lightweight enough for JSDOM.
 *
 * Strategy B-sortable: same as B but the column header is an auroraRenderComponent(SortButton)
 * instead of a plain string. The FlexRenderDirective renders SortButton and automatically
 * provides the FlexRenderComponentProps context token — no manual DI setup needed. The
 * getContext() on the fake header must return a minimal HeaderContext stub so SortButton's
 * sortIcon() signal doesn't throw on construction.
 */
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Cell, Header } from '@tanstack/angular-table';
import { auroraRenderComponent, type AuroraFeatures, type AuroraTable } from '../lib/table-engine';
import type { DataTableColumnDef } from '../types';
import { DataTable } from './data-table.component';
import { SortButton } from './sort-button.component';

/**
 * Builds a fake Table where the header is a `auroraRenderComponent(SortButton)` instead of a
 * plain string. Used by Strategy B-sortable tests to verify sortable-header alignment.
 *
 * The `getContext()` on the fake header must return a minimal HeaderContext stub so
 * SortButton's `sortIcon()` signal (which calls `this.context.column.getIsSorted()`) does
 * not throw. FlexRenderDirective provides the FlexRenderComponentProps token automatically
 * when it renders the SortButton component — no manual DI setup is needed in the test.
 */
function buildFakeTableWithSortButton(align: 'right' | undefined): AuroraTable<unknown[]> {
  const colDef: DataTableColumnDef<unknown[]> = {
    id: 'test-col',
    cell: 'Cell',
    align,
    header: () =>
      auroraRenderComponent(SortButton, {
        inputs: { label: 'Amount', align },
      }),
  };

  const column = {
    columnDef: colDef,
    getIsPinned: () => false as const,
    getStart: (_side: string) => 0,
    getAfter: (_side: string) => 0,
    getSize: () => 150,
    id: 'test-col',
  };

  /** Minimal HeaderContext stub — only the fields SortButton reads. */
  const fakeHeaderContext = {
    column: {
      getIsSorted: () => false as const,
      toggleSorting: () => {},
    },
  };

  const fakeHeaderObj = {
    id: 'test-col-header',
    colSpan: 1,
    isPlaceholder: false,
    column,
    getContext: () =>
      fakeHeaderContext as unknown as ReturnType<
        Header<AuroraFeatures, unknown[], unknown>['getContext']
      >,
  } as unknown as Header<AuroraFeatures, unknown[], unknown>;

  const fakeCellObj = {
    id: 'test-col-cell-0',
    column,
    getValue: () => 'cell-value',
    renderValue: () => 'cell-value',
    getContext: () => ({}),
  } as unknown as Cell<AuroraFeatures, unknown[], unknown>;

  const fakeRowObj = {
    id: 'row-0',
    original: [],
    getVisibleCells: () => [fakeCellObj],
  };

  return {
    getHeaderGroups: () => [{ id: 'group-0', headers: [fakeHeaderObj], depth: 0 }],
    getRowModel: () => ({ rows: [fakeRowObj] }),
    getVisibleLeafColumns: () => [column],
  } as unknown as AuroraTable<unknown[]>;
}

// ── Host wrapper for DOM render tests (Strategy B) ────────────────────────────

/**
 * Thin host component: feeds a writable signal as the `table` input so tests
 * can swap the fake table between cases without recreating the fixture.
 */
@Component({
  selector: 'au-data-table-test-host',
  imports: [DataTable],
  template: `
    <au-data-table
      [table]="tableSignal()"
      emptyMessage="No items"
    />
  `,
})
class DataTableTestHost {
  readonly tableSignal = signal<AuroraTable<unknown[]>>(buildFakeTable({}));
}

/**
 * Returns the smallest AuroraTable<unknown[]> stub the DataTable template can consume.
 * One header group with one header; ONE row with one cell so the cell path renders.
 *
 * header.column.columnDef.header is a plain string — FlexRenderDirective maps
 * strings to the `primitive` kind and exposes them as `let headerText`.
 * cell.column.columnDef.cell is likewise a plain string, exposed as `let cellText`.
 */
function buildFakeTable(colDef: Partial<DataTableColumnDef<unknown[]>>): AuroraTable<unknown[]> {
  const fullColDef: DataTableColumnDef<unknown[]> = {
    id: 'test-col',
    header: 'Amount',
    cell: 'Cell',
    ...colDef,
  } as DataTableColumnDef<unknown[]>;

  const column = {
    columnDef: fullColDef,
    getIsPinned: () => false as const,
    getStart: (_side: string) => 0,
    getAfter: (_side: string) => 0,
    getSize: () => 150,
    id: 'test-col',
  };

  const fakeHeaderObj = {
    id: 'test-col-header',
    colSpan: 1,
    isPlaceholder: false,
    column,
    getContext: () => ({}) as ReturnType<Header<AuroraFeatures, unknown[], unknown>['getContext']>,
  } as unknown as Header<AuroraFeatures, unknown[], unknown>;

  /** One fake cell whose column points at the same colDef under test. */
  const fakeCellObj = {
    id: 'test-col-cell-0',
    column,
    getValue: () => 'cell-value',
    renderValue: () => 'cell-value',
    getContext: () => ({}),
  } as unknown as Cell<AuroraFeatures, unknown[], unknown>;

  /** One fake row that exposes the single fake cell. */
  const fakeRowObj = {
    id: 'row-0',
    original: [],
    getVisibleCells: () => [fakeCellObj],
  };

  return {
    getHeaderGroups: () => [{ id: 'group-0', headers: [fakeHeaderObj], depth: 0 }],
    getRowModel: () => ({ rows: [fakeRowObj] }),
    getVisibleLeafColumns: () => [column],
  } as unknown as AuroraTable<unknown[]>;
}

/** Build a minimal fake Header<T, unknown> with the given meta on its columnDef. */
function fakeHeader(
  meta: Record<string, unknown> | undefined,
  colDefExtras?: Partial<DataTableColumnDef<unknown[]>>,
): Header<AuroraFeatures, unknown[], unknown> {
  return {
    column: {
      columnDef: { meta, ...colDefExtras } as DataTableColumnDef<unknown[]>,
      getIsPinned: () => false,
      getStart: () => 0,
      getAfter: () => 0,
    },
    colSpan: 1,
    isPlaceholder: false,
    getContext: () => ({}) as ReturnType<Header<AuroraFeatures, unknown[], unknown>['getContext']>,
  } as unknown as Header<AuroraFeatures, unknown[], unknown>;
}

/** Build a minimal fake Cell<T, unknown> with the given colDef extras. */
function fakeCell(
  colDefExtras?: Partial<DataTableColumnDef<unknown[]>>,
): Cell<AuroraFeatures, unknown[], unknown> {
  return {
    column: {
      columnDef: { ...colDefExtras } as DataTableColumnDef<unknown[]>,
      getIsPinned: () => false,
      getStart: () => 0,
      getAfter: () => 0,
    },
    getValue: () => undefined,
    renderValue: () => undefined,
  } as unknown as Cell<AuroraFeatures, unknown[], unknown>;
}

describe('DataTable — isHeaderRightAligned()', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTable] });
    // Strip heavy Spartan / TanStack template imports to allow instantiation in JSDOM.
    TestBed.overrideComponent(DataTable, { set: { imports: [], template: '' } });
  });

  it('returns true when meta.headerAlign is "right"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({ headerAlign: 'right' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(true);
  });

  it('returns false when meta.headerAlign is absent', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({});

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  it('returns false when meta is undefined', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader(undefined);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  it('returns false when meta.headerAlign is "left"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader({ headerAlign: 'left' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  // ── colDef.align → header alignment (new, TDD RED) ───────────────────────

  it('returns true when colDef.align is "right" (new column-level knob)', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader(undefined, { align: 'right' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(true);
  });

  it('returns false when colDef.align is "left"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader(undefined, { align: 'left' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });

  it('returns false when colDef.align is absent', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const header = fakeHeader(undefined);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isHeaderRightAligned(header);

    expect(result).toBe(false);
  });
});

describe('DataTable — isCellRightAligned()', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTable] });
    // Strip heavy Spartan / TanStack template imports to allow instantiation in JSDOM.
    TestBed.overrideComponent(DataTable, { set: { imports: [], template: '' } });
  });

  it('returns true when colDef.align is "right"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const cell = fakeCell({ align: 'right' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isCellRightAligned(cell);

    expect(result).toBe(true);
  });

  it('returns false when colDef.align is "left"', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const cell = fakeCell({ align: 'left' });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isCellRightAligned(cell);

    expect(result).toBe(false);
  });

  it('returns false when colDef.align is absent', () => {
    const fixture = TestBed.createComponent(DataTable);
    const component = fixture.componentInstance;
    const cell = fakeCell();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = (component as any).isCellRightAligned(cell);

    expect(result).toBe(false);
  });
});

// ── Strategy B: DOM-level render test ─────────────────────────────────────────

/**
 * Verifies that `text-right` lands on the INNER `<div>` (inside `*flexRender`)
 * for BOTH header and cell when `colDef.align === 'right'`, and is absent when
 * `align` is unset.
 *
 * This test uses the REAL DataTable template (no override) and a minimal fake
 * Table<T>. It would have failed on the pre-FIX-1 code because the binding was
 * on the `<th>` instead of the inner `<div>`, meaning the class would appear on
 * `th` (where hlmTh's `text-start` wins via Tailwind emission order) rather
 * than on the `<div>`.
 */
describe('DataTable — DOM: text-right lands on inner <div>, not on <th>', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTableTestHost] });
  });

  it('header inner <div> has text-right when colDef.align is "right"', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTable({ align: 'right' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    // The <th> must NOT carry text-right (hlmTh's text-start would win there).
    const th = el.querySelector('th');
    expect(th?.classList.contains('text-right')).toBe(false);

    // The inner <div> inside the header *flexRender container MUST carry text-right.
    const headerDiv = el.querySelector('th div');
    expect(headerDiv?.classList.contains('text-right')).toBe(true);
  });

  it('header inner <div> does NOT have text-right when colDef.align is absent', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTable({}));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const headerDiv = el.querySelector('th div');
    expect(headerDiv?.classList.contains('text-right')).toBe(false);
  });

  // ── Cell binding: text-right must land on the inner <div>, NOT on <td> ─────

  it('cell inner <div> has text-right when colDef.align is "right"', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTable({ align: 'right' }));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;

    // The <td> must NOT carry text-right — alignment belongs on the inner <div>.
    const td = el.querySelector('td');
    expect(td?.classList.contains('text-right')).toBe(false);

    // The inner <div> inside the cell *flexRender container MUST carry text-right.
    const cellDiv = el.querySelector('td div');
    expect(cellDiv?.classList.contains('text-right')).toBe(true);
  });

  it('cell inner <div> does NOT have text-right when colDef.align is absent', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTable({}));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const cellDiv = el.querySelector('td div');
    expect(cellDiv?.classList.contains('text-right')).toBe(false);
  });
});

// ── Strategy B-sortable: SortButton header alignment ──────────────────────────

/**
 * Verifies that a sortable column with `align: 'right'` renders its SortButton
 * header with `!justify-end` (right-aligned content) and NOT `!justify-start`.
 *
 * This covers the gap where string/non-sortable headers align via the inner-`<div>`
 * `text-right` class (tested above), but sortable headers render via SortButton which
 * bypasses that inner `<div>`. SortButton applies `[class.!justify-end]` on its own
 * `<button>` element when its `align` input is `'right'`.
 *
 * SCOPE: this fixture builds the SortButton descriptor directly (inputs set here), so it
 * verifies SortButton's OWN template binding — NOT that `applySortHeaders` forwards
 * `align`. That forwarding is covered separately in `column-helpers.spec.ts`.
 *
 * FAIL-ON-REVERT: removing `[class.!justify-end]` (or inverting the binding) in
 * SortButton's template will flip these assertions.
 */
describe('DataTable — DOM: SortButton header uses !justify-end when align is "right"', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTableTestHost] });
  });

  it('SortButton button has !justify-end and NOT !justify-start when align is "right"', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTableWithSortButton('right'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // SortButton renders a <button> inside the <th>
    const sortButton = el.querySelector('th button');
    expect(sortButton).toBeTruthy();
    expect(sortButton?.classList.contains('!justify-end')).toBe(true);
    expect(sortButton?.classList.contains('!justify-start')).toBe(false);
  });

  it('SortButton button has !justify-start and NOT !justify-end when align is absent', async () => {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTableWithSortButton(undefined));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const sortButton = el.querySelector('th button');
    expect(sortButton).toBeTruthy();
    expect(sortButton?.classList.contains('!justify-start')).toBe(true);
    expect(sortButton?.classList.contains('!justify-end')).toBe(false);
  });
});

/**
 * A header longer than its column is clipped by the `<th>` (`overflow-hidden`);
 * the native `title` carries the full label so hovering reveals it — the same
 * mechanism the body cells use.
 */
describe('DataTable — DOM: header exposes its full label as a native tooltip', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [DataTableTestHost] });
  });

  async function renderHeader(
    colDef: Partial<DataTableColumnDef<unknown[]>>,
  ): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(DataTableTestHost);
    fixture.componentInstance.tableSignal.set(buildFakeTable(colDef));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('<th> title is the column label when it is a string', async () => {
    const el = await renderHeader({ label: 'Selector con búsqueda asíncrona' });
    expect(el.querySelector('th')?.getAttribute('title')).toBe('Selector con búsqueda asíncrona');
  });

  it('<th> title resolves a label function', async () => {
    const el = await renderHeader({ label: () => 'Selector con búsqueda' });
    expect(el.querySelector('th')?.getAttribute('title')).toBe('Selector con búsqueda');
  });

  it('<th> has no title when the column declares no label', async () => {
    const el = await renderHeader({});
    expect(el.querySelector('th')?.hasAttribute('title')).toBe(false);
  });
});
