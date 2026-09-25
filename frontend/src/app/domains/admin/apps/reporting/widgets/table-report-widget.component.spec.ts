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

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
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
