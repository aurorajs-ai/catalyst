import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataTableColumnDef } from '../data-table/types';
import { GridElementsManagerComponent } from './grid-elements-manager.component';

interface Line {
  id?: string;
  product: string;
  quantity: number;
}

const LINE_A: Line = { id: 'l1', product: 'Widget', quantity: 10 };
const LINE_B: Line = { id: 'l2', product: 'Service', quantity: 1 };
const LINE_NEW: Line = { product: 'Draft', quantity: 0 };

const COLUMNS: DataTableColumnDef<Line>[] = [
  { id: 'product', header: 'Product', accessorKey: 'product' },
  { id: 'quantity', header: 'Qty', accessorKey: 'quantity' },
];

describe('GridElementsManagerComponent', () => {
  let fixture: ComponentFixture<GridElementsManagerComponent<Line>>;
  let component: GridElementsManagerComponent<Line>;
  let componentRef: ComponentRef<GridElementsManagerComponent<Line>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GridElementsManagerComponent],
    });

    fixture = TestBed.createComponent<GridElementsManagerComponent<Line>>(
      GridElementsManagerComponent,
    );
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('columns', COLUMNS);
  });

  describe('onAdd', () => {
    it('should emit addRequested', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      let emitCount = 0;
      component.addRequested.subscribe(() => emitCount++);

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onAdd();

      expect(emitCount).toBe(1);
    });
  });

  describe('handleEdit', () => {
    it('should emit editRequested with the row passed in', () => {
      componentRef.setInput('value', [LINE_A, LINE_B]);
      fixture.detectChanges();

      const emitted: Line[] = [];
      component.editRequested.subscribe((row) => emitted.push(row));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleEdit(LINE_B);

      expect(emitted).toEqual([LINE_B]);
    });
  });

  describe('handleDelete', () => {
    it('should set rowToDelete and open the alert dialog', () => {
      componentRef.setInput('value', [LINE_A, LINE_B]);
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: spy on the viewChild dialog
      const dialog = (component as any).deleteDialog();
      const openSpy = vi.spyOn(dialog, 'open');

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleDelete(LINE_A);

      // biome-ignore lint/suspicious/noExplicitAny: read internal signal
      expect((component as any).rowToDelete()).toBe(LINE_A);
      expect(openSpy).toHaveBeenCalledTimes(1);
    });

    it('should NOT emit deleteRequested or valueChange on the dialog open', () => {
      componentRef.setInput('value', [LINE_A]);
      fixture.detectChanges();

      const deletedRows: Line[] = [];
      const valueChanges: Line[][] = [];
      component.deleteRequested.subscribe((row) => deletedRows.push(row));
      component.valueChange.subscribe((rows) => valueChanges.push(rows));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleDelete(LINE_A);

      expect(deletedRows).toEqual([]);
      expect(valueChanges).toEqual([]);
    });
  });

  describe('onDeleteConfirmed', () => {
    it('should emit deleteRequested and valueChange with the filtered array', () => {
      componentRef.setInput('value', [LINE_A, LINE_B]);
      fixture.detectChanges();

      const deletedRows: Line[] = [];
      const valueChanges: Line[][] = [];
      component.deleteRequested.subscribe((row) => deletedRows.push(row));
      component.valueChange.subscribe((rows) => valueChanges.push(rows));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler + set signal
      (component as any).handleDelete(LINE_A);
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onDeleteConfirmed();

      expect(deletedRows).toEqual([LINE_A]);
      expect(valueChanges).toEqual([[LINE_B]]);
    });

    it('should reset rowToDelete to null after confirmation', () => {
      componentRef.setInput('value', [LINE_A]);
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleDelete(LINE_A);
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onDeleteConfirmed();

      // biome-ignore lint/suspicious/noExplicitAny: read internal signal
      expect((component as any).rowToDelete()).toBeNull();
    });

    it('should no-op when rowToDelete is null', () => {
      componentRef.setInput('value', [LINE_A]);
      fixture.detectChanges();

      const deletedRows: Line[] = [];
      const valueChanges: Line[][] = [];
      component.deleteRequested.subscribe((row) => deletedRows.push(row));
      component.valueChange.subscribe((rows) => valueChanges.push(rows));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler without prior handleDelete
      (component as any).onDeleteConfirmed();

      expect(deletedRows).toEqual([]);
      expect(valueChanges).toEqual([]);
    });

    it('should preserve row order of remaining items', () => {
      const LINE_C: Line = { id: 'l3', product: 'Middle', quantity: 5 };
      componentRef.setInput('value', [LINE_A, LINE_C, LINE_B]);
      fixture.detectChanges();

      const valueChanges: Line[][] = [];
      component.valueChange.subscribe((rows) => valueChanges.push(rows));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleDelete(LINE_C);
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onDeleteConfirmed();

      expect(valueChanges).toEqual([[LINE_A, LINE_B]]);
    });

    it('should handle deleting a newly-added row without id', () => {
      componentRef.setInput('value', [LINE_A, LINE_NEW]);
      fixture.detectChanges();

      const valueChanges: Line[][] = [];
      component.valueChange.subscribe((rows) => valueChanges.push(rows));

      // biome-ignore lint/suspicious/noExplicitAny: invoke private handler
      (component as any).handleDelete(LINE_NEW);
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onDeleteConfirmed();

      expect(valueChanges).toEqual([[LINE_A]]);
    });
  });

  describe('disabled state', () => {
    it('should mark the Add button as disabled when disabled is true', () => {
      componentRef.setInput('value', []);
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const addButton = fixture.nativeElement.querySelector(
        'button[hlmbtn]:not([hlmalertdialogcancel]):not([hlmalertdialogaction])',
      ) as HTMLButtonElement | null;
      expect(addButton?.disabled).toBe(true);
    });

    it('should leave the Add button enabled by default', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      const addButton = fixture.nativeElement.querySelector(
        'button[hlmbtn]:not([hlmalertdialogcancel]):not([hlmalertdialogaction])',
      ) as HTMLButtonElement | null;
      expect(addButton?.disabled).toBe(false);
    });
  });
});
