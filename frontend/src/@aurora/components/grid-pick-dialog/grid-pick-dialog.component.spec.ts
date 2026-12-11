import '@angular/compiler';
import { type ComponentRef } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import type { DataTableColumnDef, DataTableData, ServerTableState } from '../data-table/types';
import { GridPickDialog } from './grid-pick-dialog.component';

interface Permission {
  id: string;
  name: string;
}

const PERMISSIONS_PAGE_1: Permission[] = [
  { id: 'p1', name: 'Read' },
  { id: 'p2', name: 'Write' },
  { id: 'p3', name: 'Delete' },
];

const PERMISSIONS_PAGE_2: Permission[] = [
  { id: 'p4', name: 'Admin' },
  { id: 'p5', name: 'Audit' },
];

const COLUMNS: DataTableColumnDef<Permission>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
];

const dataPage = (rows: Permission[]): DataTableData<Permission> => ({
  count: rows.length,
  total: rows.length + 7,
  rows,
});

describe('GridPickDialog', () => {
  let fixture: ComponentFixture<GridPickDialog<Permission>>;
  let component: GridPickDialog<Permission>;
  let componentRef: ComponentRef<GridPickDialog<Permission>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        GridPickDialog,
        TranslocoTestingModule.forRoot({
          langs: { en: { Of: 'Of', RowsSelected: 'RowsSelected', AddSelected: 'AddSelected' } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    fixture = TestBed.createComponent<GridPickDialog<Permission>>(GridPickDialog);
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('columns', COLUMNS);
    componentRef.setInput('data', dataPage(PERMISSIONS_PAGE_1));
    componentRef.setInput('open', true);
    componentRef.setInput('multi', true);
    fixture.detectChanges();
  });

  describe('multi=true Apply emits selected ids', () => {
    it('emits linkRequested with the selection at Apply time', () => {
      // biome-ignore lint/suspicious/noExplicitAny: read the protected binding.selection atom
      (component as any).binding.selection.setIds(['p1', 'p3']);

      const emitted: string[][] = [];
      component.linkRequested.subscribe((ids) => emitted.push(ids));

      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onApply({ close: closeSpy });

      expect(emitted.length).toBe(1);
      expect(emitted[0].sort()).toEqual(['p1', 'p3']);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('disabledIds prevents single-pick selection', () => {
    it('blocks click on a disabled row in multi=false mode', () => {
      componentRef.setInput('multi', false);
      componentRef.setInput('disabledIds', new Set(['p1']));
      fixture.detectChanges();

      const emitted: string[][] = [];
      component.linkRequested.subscribe((ids) => emitted.push(ids));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onRowClick({ id: 'p1', name: 'Read' });

      expect(emitted).toEqual([]);
    });

    it('emits on click of non-disabled row in multi=false mode', () => {
      componentRef.setInput('multi', false);
      componentRef.setInput('disabledIds', new Set<string>());
      fixture.detectChanges();

      const emitted: string[][] = [];
      component.linkRequested.subscribe((ids) => emitted.push(ids));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onRowClick({ id: 'p2', name: 'Write' });

      expect(emitted).toEqual([['p2']]);
    });
  });

  describe('selection persists across data input changes', () => {
    it('keeps previously-selected id when data swaps to a different page', () => {
      // biome-ignore lint/suspicious/noExplicitAny: access protected binding
      (component as any).binding.selection.setIds(['p1']);

      componentRef.setInput('data', dataPage(PERMISSIONS_PAGE_2));
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: read protected atom
      const ids = (component as any).binding.selection.ids() as Set<string>;
      expect(ids.has('p1')).toBe(true);

      const emitted: string[][] = [];
      component.linkRequested.subscribe((received) => emitted.push(received));
      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onApply({ close: closeSpy });

      expect(emitted).toEqual([['p1']]);
    });
  });

  describe('cancel emits closed without linkRequested', () => {
    it('does not emit linkRequested on cancel', () => {
      // biome-ignore lint/suspicious/noExplicitAny: access protected binding
      (component as any).binding.selection.setIds(['p1', 'p2']);

      const linkEmitted: string[][] = [];
      component.linkRequested.subscribe((ids) => linkEmitted.push(ids));

      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onCancel({ close: closeSpy });

      expect(linkEmitted).toEqual([]);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });

    it('emits closed when Cancel closes the dialog', async () => {
      let closedCount = 0;
      component.closed.subscribe(() => closedCount++);
      const cancel = Array.from(document.body.querySelectorAll('button')).find(
        (button) => button.textContent?.trim() === 'Cancel',
      );

      cancel?.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(cancel).toBeDefined();
      expect(closedCount).toBe(1);
    });
  });

  describe('multi=false closes after the pick', () => {
    it('emits closed after emitting the picked id', () => {
      componentRef.setInput('multi', false);
      fixture.detectChanges();
      const events: string[] = [];
      component.linkRequested.subscribe((ids) => events.push(`link:${ids.join(',')}`));
      component.closed.subscribe(() => events.push('closed'));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onRowClick({ id: 'p2', name: 'Write' });

      expect(events).toEqual(['link:p2', 'closed']);
    });
  });

  describe('open=false resets selection', () => {
    it('clears selection when open transitions to false', () => {
      // biome-ignore lint/suspicious/noExplicitAny: access protected binding
      (component as any).binding.selection.setIds(['p1']);

      componentRef.setInput('open', false);
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: read protected atom
      const ids = (component as any).binding.selection.ids() as Set<string>;
      expect(ids.size).toBe(0);
    });
  });

  describe('cross-page selection count', () => {
    it('shows the selection of every page in the footer and in Apply', () => {
      // biome-ignore lint/suspicious/noExplicitAny: access protected binding
      const binding = (component as any).binding;
      binding.selection.setIds(['p1', 'p2']);
      componentRef.setInput('data', dataPage(PERMISSIONS_PAGE_2));
      fixture.detectChanges();
      binding.selection.setIds(['p1', 'p2', 'p4']);
      fixture.detectChanges();

      // The dialog content is portalled into the overlay container, outside the fixture element.
      const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
      expect(text).toContain('3 Of 9 RowsSelected');
      expect(text).toMatch(/AddSelected\s*\(3\)/);
    });
  });

  describe('footer text', () => {
    const footerText = (): string => (document.body.textContent ?? '').replace(/\s+/g, ' ');

    it('shows the row count and no selection text in single-pick mode', () => {
      componentRef.setInput('multi', false);
      fixture.detectChanges();

      expect(footerText()).toMatch(/\d+ Rows\b/);
      expect(footerText()).not.toContain('RowsSelected');
    });

    it('keeps the selection text in multi mode', () => {
      expect(footerText()).toContain('0 Of');
      expect(footerText()).toContain('RowsSelected');
    });
  });

  describe('default labels', () => {
    const es = {
      AddSelected: 'Añadir seleccionados',
      Cancel: 'Cancelar',
      SearchPlaceholder: 'Filtrar...',
    };

    const renderIn = (labels: Record<string, string>, bound: Record<string, string> = {}) => {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        imports: [
          GridPickDialog,
          TranslocoTestingModule.forRoot({
            langs: { es: labels },
            translocoConfig: { defaultLang: 'es', availableLangs: ['es'] },
            preloadLangs: true,
          }),
        ],
      });
      const f = TestBed.createComponent<GridPickDialog<Permission>>(GridPickDialog);
      f.componentRef.setInput('columns', COLUMNS);
      f.componentRef.setInput('data', dataPage(PERMISSIONS_PAGE_1));
      f.componentRef.setInput('open', true);
      for (const [k, v] of Object.entries(bound)) f.componentRef.setInput(k, v);
      f.detectChanges();
      return f;
    };

    it('renders the translated root keys when no label is bound', () => {
      renderIn(es);
      const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
      expect(text).toContain('Cancelar');
      const search = document.body.querySelector('input[placeholder="Filtrar..."]');
      expect(search).not.toBeNull();
    });

    it('renders the translated Apply label when a selection exists', () => {
      const f = renderIn(es);
      // biome-ignore lint/suspicious/noExplicitAny: access protected binding
      (f.componentInstance as any).binding.selection.setIds(['p1']);
      f.detectChanges();
      const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
      expect(text).toContain('Añadir seleccionados (1)');
    });

    it('lets a bound label win over the translation', () => {
      renderIn(es, { cancelLabel: 'Cerrar' });
      const text = (document.body.textContent ?? '').replace(/\s+/g, ' ');
      expect(text).toContain('Cerrar');
      expect(text).not.toContain('Cancelar');
    });
  });

  describe('emitted ServerTableState (stateChange)', () => {
    it('carries filter: null and no columnFilters', () => {
      const emitted: ServerTableState[] = [];
      component.stateChange.subscribe((state) => emitted.push(state));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private emitter
      (component as any).emitStateChange();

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
