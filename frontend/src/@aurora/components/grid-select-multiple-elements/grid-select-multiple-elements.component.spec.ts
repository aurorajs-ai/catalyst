import '@angular/compiler';
import { ComponentRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import type { DataTableColumnDef } from '../data-table/types';
import { GridSelectMultipleElementsComponent } from './grid-select-multiple-elements.component';

interface Role {
  id: string;
  name: string;
}

const ROLES: Role[] = [
  { id: 'r1', name: 'Admin' },
  { id: 'r2', name: 'Editor' },
  { id: 'r3', name: 'Viewer' },
];

const COLUMNS: DataTableColumnDef<Role>[] = [
  { id: 'name', header: 'Name', accessorKey: 'name' },
];

describe('GridSelectMultipleElementsComponent', () => {
  let fixture: ComponentFixture<GridSelectMultipleElementsComponent<Role>>;
  let component: GridSelectMultipleElementsComponent<Role>;
  let componentRef: ComponentRef<GridSelectMultipleElementsComponent<Role>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [GridSelectMultipleElementsComponent],
    });

    fixture = TestBed.createComponent<GridSelectMultipleElementsComponent<Role>>(
      GridSelectMultipleElementsComponent,
    );
    component = fixture.componentInstance;
    componentRef = fixture.componentRef;
    componentRef.setInput('columns', COLUMNS);
    componentRef.setInput('options', ROLES);
  });

  describe('selectedValueSet computed', () => {
    it('should be empty when value is empty', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      const set = (component as any).selectedValueSet() as Set<string>;
      expect(set.size).toBe(0);
    });

    it('should contain all ids from value', () => {
      componentRef.setInput('value', ['r1', 'r3']);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: access protected computed for test
      const set = (component as any).selectedValueSet() as Set<string>;
      expect(set.has('r1')).toBe(true);
      expect(set.has('r3')).toBe(true);
      expect(set.has('r2')).toBe(false);
    });
  });

  describe('onApply', () => {
    it('should emit selected ids and close the dialog', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: mutate table row-selection for the test
      (component as any).table.setRowSelection({ '0': true, '2': true });

      const emitted: string[][] = [];
      component.valueChange.subscribe((v) => emitted.push(v));

      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onApply({ close: closeSpy });

      expect(emitted).toEqual([['r1', 'r3']]);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });

    it('should emit empty array when nothing is selected', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      const emitted: string[][] = [];
      component.valueChange.subscribe((v) => emitted.push(v));

      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onApply({ close: closeSpy });

      expect(emitted).toEqual([[]]);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('onCancel', () => {
    it('should close the dialog without emitting valueChange', () => {
      componentRef.setInput('value', ['r1']);
      fixture.detectChanges();

      const emitted: string[][] = [];
      component.valueChange.subscribe((v) => emitted.push(v));

      const closeSpy = vi.fn();
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onCancel({ close: closeSpy });

      expect(emitted).toEqual([]);
      expect(closeSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('onSearchChange', () => {
    it('should propagate the search string to the host', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      const emitted: string[] = [];
      component.searchChange.subscribe((v) => emitted.push(v));

      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onSearchChange('admin');
      // biome-ignore lint/suspicious/noExplicitAny: invoke protected handler
      (component as any).onSearchChange('editor');

      expect(emitted).toEqual(['admin', 'editor']);
    });
  });

  describe('syncSelectionFromValue', () => {
    it('should set TanStack row-selection state based on value', () => {
      componentRef.setInput('value', ['r2']);
      fixture.detectChanges();

      // biome-ignore lint/suspicious/noExplicitAny: invoke private helper
      (component as any).syncSelectionFromValue();

      // biome-ignore lint/suspicious/noExplicitAny: read protected table state
      const selection = (component as any).table.getState().rowSelection;
      // TanStack row.id defaults to string of index — row index 1 corresponds to 'r2'.
      expect(selection['1']).toBe(true);
      expect(selection['0']).toBeFalsy();
      expect(selection['2']).toBeFalsy();
    });

    it('should clear previous selection when called again with smaller value', () => {
      componentRef.setInput('value', ['r1', 'r2', 'r3']);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: invoke private helper
      (component as any).syncSelectionFromValue();

      componentRef.setInput('value', ['r2']);
      fixture.detectChanges();
      // biome-ignore lint/suspicious/noExplicitAny: invoke private helper
      (component as any).syncSelectionFromValue();

      // biome-ignore lint/suspicious/noExplicitAny: read protected table state
      const selection = (component as any).table.getState().rowSelection;
      expect(selection['0']).toBeFalsy();
      expect(selection['1']).toBe(true);
      expect(selection['2']).toBeFalsy();
    });
  });

  describe('disabled state', () => {
    it('should mark the trigger button as disabled when disabled is true', () => {
      componentRef.setInput('value', []);
      componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const triggerButton = fixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;
      expect(triggerButton?.disabled).toBe(true);
    });

    it('should leave the trigger button enabled by default', () => {
      componentRef.setInput('value', []);
      fixture.detectChanges();

      const triggerButton = fixture.nativeElement.querySelector(
        'button[hlmdialogtrigger]',
      ) as HTMLButtonElement | null;
      expect(triggerButton?.disabled).toBe(false);
    });
  });
});
