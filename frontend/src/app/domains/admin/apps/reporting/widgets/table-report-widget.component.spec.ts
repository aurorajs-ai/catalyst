/**
 * TDD spec for the Table report widget (tasks.md 4.8), happy path only.
 *
 * Same Apollo-mock escape hatch as the sibling widget specs (vitest refuses
 * `vi.mock` on the relative sub-barrel import).
 *
 * Every assertion fails if the corresponding logic regresses:
 *   - only the CHOSEN columns are rendered, in the report's own column order;
 *   - at most the configured N rows are shown, even when the report returns more;
 *   - no sort control (clickable header), filter control, or pagination control
 *     is rendered — `au-data-table` renders the ROWS directly.
 */
import '@angular/compiler';

import { DestroyRef, type EnvironmentInjector } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { TableReportWidgetComponent } from './table-report-widget.component';

// ── Raw wire fixture ──────────────────────────────────────────────────────────

function rawResult(rows: unknown[][]) {
  return {
    tooLarge: null,
    columns: [
      { key: 'customer', label: 'Customer', type: 'dimension', unit: null },
      { key: 'billed', label: 'Billed', type: 'measure', unit: null },
      { key: 'region', label: 'Region', type: 'dimension', unit: null },
    ],
    rows,
    meta: { total: null, mode: 'client' },
  };
}

function manyRows(n: number): unknown[][] {
  return Array.from({ length: n }, (_, i) => [`Customer ${i}`, i * 10, 'EU']);
}

const baseConfig = {
  version: 1,
  reportId: 'r1',
  filters: {},
  mapping: { columns: ['customer', 'billed'], limit: 5 },
};

// ── Harness ──────────────────────────────────────────────────────────────────

function setup(config: unknown, result: unknown): ComponentFixture<TableReportWidgetComponent> {
  const mutate = vi.fn(() => of({ data: { reportingExecuteReportReport: result } }));

  TestBed.configureTestingModule({
    imports: [
      TableReportWidgetComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: { reporting: {} } },
        translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
      }),
    ],
    providers: [provideRouter([]), { provide: Apollo, useValue: { mutate } }],
  });
  const fixture = TestBed.createComponent(TableReportWidgetComponent);
  TestBed.runInInjectionContext(() => {
    fixture.componentRef.setInput('config', config);
  });
  fixture.detectChanges();
  return fixture;
}

function headerTexts(fixture: ComponentFixture<TableReportWidgetComponent>): string[] {
  return fixture.debugElement
    .queryAll(By.css('th'))
    .map((el) => (el.nativeElement.textContent as string).trim());
}

function bodyRowCount(fixture: ComponentFixture<TableReportWidgetComponent>): number {
  return fixture.debugElement.queryAll(By.css('tbody tr')).length;
}

function bodyRowTexts(fixture: ComponentFixture<TableReportWidgetComponent>): string[] {
  return fixture.debugElement
    .queryAll(By.css('tbody tr'))
    .map((el) => (el.nativeElement.textContent as string).trim());
}

// ── Columns and row cap ───────────────────────────────────────────────────────

describe('TableReportWidgetComponent — chosen columns and row cap', () => {
  it('shows only the chosen columns, in the report column order', () => {
    const fixture = setup(baseConfig, rawResult(manyRows(2)));
    expect(headerTexts(fixture)).toEqual(['Customer', 'Billed']);
  });

  it('shows at most the configured N rows of a larger result', () => {
    const fixture = setup(baseConfig, rawResult(manyRows(40)));
    expect(bodyRowCount(fixture)).toBe(5);
  });

  // Item 4d (SPEC CONFORMITY): the prior test only asserted the COUNT (5), which would also
  // pass for the LAST 5 rows or 5 arbitrarily reordered rows. This asserts the actual cell
  // values, in the report's OWN row order — the spec's "top N", not "any N".
  it('keeps the FIRST N rows in the report’s own order, not the last N or a reordered slice', () => {
    const fixture = setup(baseConfig, rawResult(manyRows(40)));
    const rows = bodyRowTexts(fixture);

    expect(rows).toHaveLength(5);
    rows.forEach((text, i) => {
      expect(text).toContain(`Customer ${i}`);
      expect(text).toContain(`${i * 10}`);
    });
    // Rows beyond the first 5 (e.g. the LAST row of the 40) must be absent from the tile.
    const rendered = rows.join(' | ');
    expect(rendered).not.toContain('Customer 5');
    expect(rendered).not.toContain('Customer 39');
  });
});

// ── No sort / filter / pagination controls ───────────────────────────────────

describe('TableReportWidgetComponent — no in-tile controls', () => {
  it('renders no sort button, filter input, or pagination control', () => {
    const fixture = setup(baseConfig, rawResult(manyRows(2)));
    const el: HTMLElement = fixture.nativeElement;

    expect(el.querySelector('button[aria-label*="sort" i]')).toBeNull();
    expect(el.querySelector('[data-testid="sort-button"]')).toBeNull();
    expect(el.querySelector('input[type="search"]')).toBeNull();
    expect(el.querySelector('au-table-pagination')).toBeNull();
    expect(el.querySelector('au-column-toggle')).toBeNull();
    expect(el.querySelector('au-table-export')).toBeNull();
  });
});

// ── Table lifecycle ───────────────────────────────────────────────────────────

describe('TableReportWidgetComponent — superseded runs', () => {
  it('keeps the newer table when an older response settles after it', () => {
    const responses: Subject<unknown>[] = [];
    const mutate = vi.fn(() => {
      const response = new Subject<unknown>();
      responses.push(response);
      return response;
    });
    TestBed.configureTestingModule({
      imports: [
        TableReportWidgetComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: {} } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
      providers: [provideRouter([]), { provide: Apollo, useValue: { mutate } }],
    });
    const fixture = TestBed.createComponent(TableReportWidgetComponent);
    fixture.componentRef.setInput('config', baseConfig);
    fixture.detectChanges(); // run 1 (older)
    fixture.componentInstance.refresh(); // run 2 (newer)
    expect(responses).toHaveLength(2);
    const reply = (rows: unknown[][]) => ({
      data: { reportingExecuteReportReport: rawResult(rows) },
    });

    responses[1].next(reply(manyRows(2)));
    fixture.detectChanges();
    const newerInjector = fixture.componentInstance['_tableInjector'] as EnvironmentInjector;
    const newerReleased = vi.fn();
    newerInjector.get(DestroyRef).onDestroy(newerReleased);

    responses[0].next(reply(manyRows(40)));
    fixture.detectChanges();

    expect(newerReleased).not.toHaveBeenCalled();
    expect(bodyRowCount(fixture)).toBe(2);
  });
});

describe('TableReportWidgetComponent — table lifecycle', () => {
  it('releases the previous table when a refresh replaces it, and the last one on destroy', () => {
    const fixture = setup(baseConfig, rawResult(manyRows(2)));
    const component = fixture.componentInstance;
    const firstReleased = vi.fn();
    (component['_tableInjector'] as EnvironmentInjector).get(DestroyRef).onDestroy(firstReleased);

    component.refresh();
    expect(firstReleased).toHaveBeenCalledTimes(1);

    const secondReleased = vi.fn();
    (component['_tableInjector'] as EnvironmentInjector).get(DestroyRef).onDestroy(secondReleased);
    fixture.destroy();

    expect(secondReleased).toHaveBeenCalledTimes(1);
  });
});
