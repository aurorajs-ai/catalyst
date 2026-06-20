/**
 * Tests for the Table archetype (task 2.3).
 *
 * Coverage:
 *   A. Top-N bound — source returns 10 rows, maxRows=5 → rows computed returns 5
 *   B. Top-N bound — source returns exactly 5, maxRows=5 → shows 5
 *   C. Top-N bound — source returns 3, maxRows=5 → shows 3 (no padding)
 *   D. defineTableWidget — factory output shape
 *   E. Type-level check: missing source or columns is a compile error (comment-asserted)
 *   F. No interactive controls — rendered table has no <input>, <select>, <button>
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import type { WidgetDataSource } from '../widget-data-source';
import { defineTableWidget } from './table-widget';
import { TableWidgetComponent } from './table-widget.component';

// ── Row helpers ───────────────────────────────────────────────────────────────

function makeRows(n: number): Record<string, unknown>[] {
  return Array.from({ length: n }, (_, i) => ({ id: i, name: `Row ${i}` }));
}

const COLUMNS = [
  { key: 'id', header: 'ID' },
  { key: 'name', header: 'Name' },
];

// ── A. Top-N bound — 10 rows, maxRows=5 ──────────────────────────────────────

describe('TableWidgetComponent — top-N bound (10 rows → 5)', () => {
  it('rows computed returns at most maxRows entries', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(makeRows(10)),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
      // maxRows defaults to 5
    });
    fixture.detectChanges();

    const rows = (fixture.componentInstance as TableWidgetComponent).rows();
    expect(rows).toHaveLength(5);
  });
});

// ── B. Top-N bound — exactly N rows ──────────────────────────────────────────

describe('TableWidgetComponent — top-N bound (exactly 5 rows)', () => {
  it('shows all 5 rows when source returns exactly maxRows', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(makeRows(5)),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
    });
    fixture.detectChanges();

    const rows = (fixture.componentInstance as TableWidgetComponent).rows();
    expect(rows).toHaveLength(5);
  });
});

// ── C. Top-N bound — fewer than N rows ───────────────────────────────────────

describe('TableWidgetComponent — top-N bound (3 rows, maxRows=5)', () => {
  it('shows all 3 rows without padding when source returns fewer than maxRows', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(makeRows(3)),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
    });
    fixture.detectChanges();

    const rows = (fixture.componentInstance as TableWidgetComponent).rows();
    expect(rows).toHaveLength(3);
  });
});

// ── D. defineTableWidget — factory output shape ───────────────────────────────

describe('defineTableWidget — factory output shape', () => {
  it('returns a valid AuroraWidgetDef with correct id, inputs.source, and inputs.columns', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of([]),
    };

    const def = defineTableWidget({
      id: 'test.table',
      translation: 'test.table.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
      columns: COLUMNS,
    });

    expect(def.id).toBe('test.table');
    expect(def.inputs?.['source']).toBe(source);
    expect(def.inputs?.['columns']).toBe(COLUMNS);
    expect(def.span).toBeDefined();
    expect(def.span.defaultCols).toBe(4);
    expect(def.span.defaultRows).toBe(4);
    expect(typeof def.component).toBe('function');
  });

  it('component thunk lazily resolves to TableWidgetComponent', async () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of([]),
    };
    const def = defineTableWidget({
      id: 'test.table.resolve',
      translation: 'test.table.resolve.title',
      iconUrl: 'https://example.com/icon.svg',
      source,
      columns: COLUMNS,
    });

    const resolved = await def.component();
    expect(resolved).toBe(TableWidgetComponent);
  });

  // E. Type-level check: missing `source` or `columns` must be compile errors.
  // The calls below would fail TS if uncommented:
  //   defineTableWidget({ id: 'x', translation: 'x', iconUrl: 'x', columns: COLUMNS })
  //   defineTableWidget({ id: 'x', translation: 'x', iconUrl: 'x', source })
});

// ── F. No interactive controls ────────────────────────────────────────────────

describe('TableWidgetComponent — no interactive controls', () => {
  it('renders no <input>, <select>, or <button> elements', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(makeRows(3)),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('input')).toBeNull();
    expect(el.querySelector('select')).toBeNull();
    expect(el.querySelector('button')).toBeNull();
  });
});
