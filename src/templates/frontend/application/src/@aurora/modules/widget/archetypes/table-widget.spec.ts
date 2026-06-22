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
import { TranslocoTestingModule } from '@jsverse/transloco';
import { of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';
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

/** Minimal TranslocoTestingModule shared across all tests that create a TableWidgetComponent.
 *  `availableLangs` MUST be set; without it Transloco treats 'en' as a scope and prepends
 *  it to every key, causing all translate() lookups to fail with 'en.Key' as the result. */
const TRANSLOCO_TESTING = TranslocoTestingModule.forRoot({
  langs: { en: {}, es: {} },
  translocoConfig: { defaultLang: 'en', availableLangs: ['en', 'es'] },
});

// ── A. Top-N bound — 10 rows, maxRows=5 ──────────────────────────────────────

describe('TableWidgetComponent — top-N bound (10 rows → 5)', () => {
  it('rows computed returns at most maxRows entries', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of(makeRows(10)),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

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

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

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

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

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

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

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

// ── G. Error state rendered ───────────────────────────────────────────────────

describe('TableWidgetComponent — error state rendered', () => {
  it('renders [data-testid="error-state"] when the source errors', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => throwError(() => new Error('table error')),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If the template has no error branch, the element would be absent → FAILS.
    expect(el.querySelector('[data-testid="error-state"]')).not.toBeNull();
    // Loading skeleton must not be visible.
    expect(el.querySelector('.animate-pulse')).toBeNull();
  });
});

// ── H. Loading skeleton rendered ──────────────────────────────────────────────

describe('TableWidgetComponent — loading skeleton rendered', () => {
  it('renders the loading skeleton while the source has not emitted', () => {
    const subject = new Subject<Record<string, unknown>[]>();
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => subject.asObservable(),
    };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', COLUMNS);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    // If loading skeleton is not rendered while pending, this would be null → FAILS.
    expect(el.querySelector('.animate-pulse')).not.toBeNull();
    expect(el.querySelector('[data-testid="error-state"]')).toBeNull();
  });
});

// ── I. Unsubscribe on refresh — primary source (_state) ──────────────────────

describe('TableWidgetComponent — unsubscribe on refresh (primary source)', () => {
  it('tears down the previous _state subscription on refresh (unsubscribe-on-refresh)', () => {
    const subjects: Subject<Record<string, unknown>[]>[] = [];
    const connect = vi.fn(() => {
      const s = new Subject<Record<string, unknown>[]>();
      subjects.push(s);
      return s.asObservable();
    });
    const source: WidgetDataSource<Record<string, unknown>[]> = { kind: 'observable', connect };

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });
    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', [{ key: 'name', header: 'Name' }]);
    });
    fixture.detectChanges(); // first run subscribes to subjects[0]

    expect(subjects[0].observed).toBe(true);

    (fixture.componentInstance as TableWidgetComponent).refresh(); // should unsubscribe subjects[0], subscribe subjects[1]

    // BITE: if `this._state()?.unsubscribe()` is removed from _run(), subjects[0] stays observed.
    expect(subjects[0].observed).toBe(false);
    expect(subjects[1].observed).toBe(true);
  });
});

// ── J. cellDisplay helper — boolean and object rendering (W6c) ────────────────

describe('TableWidgetComponent — cellDisplay helper', () => {
  it('renders boolean true as "Yes" in a table cell (W6c)', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of([{ id: 1, revoked: true }]),
    };
    const cols = [{ key: 'revoked', header: 'Revoked' }];

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', cols);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const cells = el.querySelectorAll('td');
    // If booleans were not formatted, the cell would contain the raw "true" string → FAILS.
    expect(cells[0].textContent?.trim()).toBe('Yes');
  });

  it('renders boolean false as "No" in a table cell (W6c)', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of([{ id: 1, revoked: false }]),
    };
    const cols = [{ key: 'revoked', header: 'Revoked' }];

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', cols);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const cells = el.querySelectorAll('td');
    expect(cells[0].textContent?.trim()).toBe('No');
  });

  it('renders null/undefined cell value as "—" (W6c)', () => {
    const source: WidgetDataSource<Record<string, unknown>[]> = {
      kind: 'observable',
      connect: () => of([{ id: 1, missing: null }]),
    };
    const cols = [{ key: 'missing', header: 'Missing' }];

    TestBed.configureTestingModule({ imports: [TableWidgetComponent, TRANSLOCO_TESTING] });

    const fixture = TestBed.createComponent(TableWidgetComponent);
    TestBed.runInInjectionContext(() => {
      fixture.componentRef.setInput('source', source);
      fixture.componentRef.setInput('columns', cols);
    });
    fixture.detectChanges();

    const el: HTMLElement = fixture.nativeElement;
    const cells = el.querySelectorAll('td');
    expect(cells[0].textContent?.trim()).toBe('—');
  });
});
