import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { useStaticDataTable } from '../../../composables/presets/use-static-data-table';
import { AuroraRender, auroraRenderComponent } from '../lib/table-engine';
import type { DataTableColumnDef } from '../types';
import { HeadSelection } from './head-selection.component';

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: '1', name: 'a' },
  { id: '2', name: 'b' },
  { id: '3', name: 'c' },
];

const COLUMNS: DataTableColumnDef<Row>[] = [
  { id: 'select', header: () => auroraRenderComponent(HeadSelection) },
  { id: 'name', accessorKey: 'name' },
];

@Component({
  selector: 'au-head-selection-host',
  imports: [AuroraRender],
  template: `
    @for (group of table.getHeaderGroups(); track group.id) {
      @for (header of group.headers; track header.id) {
        <ng-container *flexRender="header.column.columnDef.header; props: header.getContext()" />
      }
    }
  `,
})
class Host {
  readonly table = useStaticDataTable<Row>({
    rows: () => ROWS,
    columns: COLUMNS,
    getRowId: (row) => row.id,
    enableRowSelection: true,
  }).table;
}

function mount(): { fixture: ComponentFixture<Host>; checkbox: () => HlmCheckbox } {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  return {
    fixture,
    checkbox: () => fixture.debugElement.query(By.directive(HlmCheckbox)).componentInstance,
  };
}

describe('HeadSelection', () => {
  it('is empty when no row is selected', () => {
    const { checkbox } = mount();

    expect(checkbox().checked()).toBe(false);
    expect(checkbox().indeterminate()).toBe(false);
  });

  it('is indeterminate and not checked when some rows are selected', () => {
    const { fixture, checkbox } = mount();

    fixture.componentInstance.table.getRow('1').toggleSelected(true);
    fixture.detectChanges();

    expect(checkbox().checked()).toBe(false);
    expect(checkbox().indeterminate()).toBe(true);
  });

  it('is checked and not indeterminate when every row is selected', () => {
    const { fixture, checkbox } = mount();

    fixture.componentInstance.table.toggleAllRowsSelected(true);
    fixture.detectChanges();

    expect(checkbox().checked()).toBe(true);
    expect(checkbox().indeterminate()).toBe(false);
  });
});
