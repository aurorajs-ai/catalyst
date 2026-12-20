import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { useStaticDataTable } from '../../../composables/presets/use-static-data-table';
import { AuroraRender, auroraRenderComponent } from '../lib/table-engine';
import type { DataTableColumnDef } from '../types';
import { HeadSelection } from './head-selection.component';
import { RowSelection } from './row-selection.component';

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
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
  });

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

const SELECTION_COLUMNS: DataTableColumnDef<Row>[] = [
  {
    id: 'select',
    header: () => auroraRenderComponent(HeadSelection),
    cell: () => auroraRenderComponent(RowSelection),
  },
  { id: 'name', accessorKey: 'name' },
];

@Component({
  selector: 'au-select-all-host',
  imports: [AuroraRender],
  template: `
    @for (group of table.getHeaderGroups(); track group.id) {
      @for (header of group.headers; track header.id) {
        <ng-container *flexRender="header.column.columnDef.header; props: header.getContext()" />
      }
    }
    @for (row of table.getRowModel().rows; track row.id) {
      @for (cell of row.getVisibleCells(); track cell.id) {
        <ng-container *flexRender="cell.column.columnDef.cell; props: cell.getContext()" />
      }
    }
  `,
})
class SelectAllHost {
  readonly table = useStaticDataTable<Row>({
    rows: () => ROWS,
    columns: SELECTION_COLUMNS,
    getRowId: (row) => row.id,
    enableRowSelection: true,
  }).table;
}

describe('select all with the row checkboxes', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        TranslocoTestingModule.forRoot({
          langs: { en: {} },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
        }),
      ],
    });
  });

  // The header checkbox is the first one, the row checkboxes follow.
  function clickAndRead(fixture: ComponentFixture<SelectAllHost>): boolean[] {
    const boxes = fixture.debugElement.queryAll(By.directive(HlmCheckbox));
    boxes[0].query(By.css('button')).nativeElement.click();
    fixture.detectChanges();
    return fixture.debugElement
      .queryAll(By.directive(HlmCheckbox))
      .slice(1)
      .map((box) => (box.componentInstance as HlmCheckbox).checked());
  }

  it('checks every row checkbox on the first click and unchecks them on the second', () => {
    const fixture = TestBed.createComponent(SelectAllHost);
    fixture.detectChanges();

    expect(clickAndRead(fixture)).toEqual([true, true, true]);
    expect(clickAndRead(fixture)).toEqual([false, false, false]);
  });
});
