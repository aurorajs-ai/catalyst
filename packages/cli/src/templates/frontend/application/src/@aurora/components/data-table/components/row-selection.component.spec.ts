import '@angular/compiler';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { HlmCheckbox } from '@spartan-ng/helm/checkbox';
import { useStaticDataTable } from '../../../composables/presets/use-static-data-table';
import { AuroraRender, auroraRenderComponent } from '../lib/table-engine';
import type { DataTableColumnDef } from '../types';
import { RowSelection } from './row-selection.component';

interface Row {
  id: string;
  name: string;
}

const COLUMNS: DataTableColumnDef<Row>[] = [
  { id: 'select', cell: () => auroraRenderComponent(RowSelection) },
  { id: 'name', accessorKey: 'name' },
];

@Component({
  selector: 'au-row-selection-host',
  imports: [AuroraRender],
  template: `
    @for (row of table.getRowModel().rows; track row.id) {
      @for (cell of row.getVisibleCells(); track cell.id) {
        <ng-container *flexRender="cell.column.columnDef.cell; props: cell.getContext()" />
      }
    }
  `,
})
class Host {
  readonly table = useStaticDataTable<Row>({
    rows: () => [
      { id: '1', name: 'a' },
      { id: '2', name: 'b' },
    ],
    columns: COLUMNS,
    getRowId: (row) => row.id,
    enableRowSelection: true,
  }).table;
}

describe('RowSelection', () => {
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

  it('selects its row when the checkbox reports a check, without throwing', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const first: HlmCheckbox = fixture.debugElement.queryAll(By.directive(HlmCheckbox))[0]
      .componentInstance;

    first.checkedChange.emit(true);
    fixture.detectChanges();

    expect(fixture.componentInstance.table.getSelectedRowModel().rows.map((r) => r.id)).toEqual([
      '1',
    ]);
  });

  it('unselects its row when the checkbox reports an uncheck', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    fixture.componentInstance.table.getRow('2').toggleSelected(true);
    fixture.detectChanges();
    const second: HlmCheckbox = fixture.debugElement.queryAll(By.directive(HlmCheckbox))[1]
      .componentInstance;

    second.checkedChange.emit(false);
    fixture.detectChanges();

    expect(fixture.componentInstance.table.getSelectedRowModel().rows).toEqual([]);
  });
});
