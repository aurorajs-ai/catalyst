import '@angular/compiler';
import { type ComponentRef } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridSelectMultipleElements } from './grid-select-multiple-elements.component';

interface Permission {
  id: string;
  name: string;
}

const PERMISSIONS: Permission[] = [
  { id: 'p1', name: 'hub.app.app1.access' },
  { id: 'p2', name: 'hub.app.app2.access' },
];

const COLUMNS: DataTableColumnDef<Permission>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
];

const dataPage = (rows: Permission[]): DataTableData<Permission> => ({
  count: rows.length,
  total: rows.length + 14,
  rows,
});

describe('GridSelectMultipleElements', () => {
  let fixture: ComponentFixture<GridSelectMultipleElements<Permission>>;
  let component: GridSelectMultipleElements<Permission>;
  let componentRef: ComponentRef<GridSelectMultipleElements<Permission>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        GridSelectMultipleElements,
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    });
    fixture = TestBed.createComponent<GridSelectMultipleElements<Permission>>(
      GridSelectMultipleElements,
    );
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('linkedColumns', COLUMNS);
    componentRef.setInput('candidatesColumns', COLUMNS);
    componentRef.setInput('linkedData', dataPage(PERMISSIONS));
    fixture.detectChanges();
  });

  describe('search does not double-fetch (linkedStateChange)', () => {
    it('does not emit a stale empty-search state from the page reset', () => {
      // Navigate to a non-zero page first, so the reset-to-page-0 that
      // `onLinkedSearch` performs is a REAL pagination change — faithful to the
      // reported repro (search after having paginated).
      // biome-ignore lint/suspicious/noExplicitAny: drive the protected binding atom
      (component as any).binding.pagination.set({ pageIndex: 2, pageSize: 10 });
      fixture.detectChanges();

      const emitted: ServerTableState[] = [];
      component.linkedStateChange.subscribe((state) => emitted.push(state));

      // The user types a search term. `onLinkedSearch` sets the RAW search signal
      // (the DEBOUNCED value is still '') and resets pagination to page 0. We flush
      // effects WITHOUT advancing the 300ms debounce timer.
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onLinkedSearch('hub.app.app1.access');
      fixture.detectChanges();

      // The search effect must react ONLY to the debounced search value, never to
      // the pagination reset. When it also tracked `pagination.state()`, the reset
      // woke it with an empty search term — the phantom no-search request the user
      // observed. Nothing must emit before the debounce settles.
      expect(emitted).toEqual([]);
    });
  });

  describe('emitted ServerTableState (linkedStateChange)', () => {
    it('carries filter: null and no columnFilters', () => {
      const emitted: ServerTableState[] = [];
      component.linkedStateChange.subscribe((state) => emitted.push(state));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private emitter
      (component as any).emitLinkedStateChange();

      expect(emitted).toHaveLength(1);
      expect(emitted[0]).toEqual({
        sorting: [],
        pagination: { pageIndex: 0, pageSize: 10 },
        filter: null,
        search: '',
      });
      expect('columnFilters' in emitted[0]).toBe(false);
    });
  });
});
