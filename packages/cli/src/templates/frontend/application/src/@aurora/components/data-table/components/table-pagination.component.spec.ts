import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { useDataTable } from '../../../composables/presets/use-data-table';
import type { DataTableColumnDef } from '../types';
import { TablePagination } from './table-pagination.component';

interface Row {
  id: string;
  name: string;
}

const ROWS: Row[] = [
  { id: 'a', name: 'A' },
  { id: 'b', name: 'B' },
  { id: 'c', name: 'C' },
];

const COLUMNS: DataTableColumnDef<Row>[] = [{ id: 'name', header: 'Name', accessorKey: 'name' }];

@Component({
  selector: 'au-table-pagination-test-host',
  imports: [TablePagination],
  template: `
    <au-table-pagination
      [table]="binding.table"
      [selectedCount]="selectedCount()"
    />
  `,
})
class Host {
  readonly binding = useDataTable<Row>({
    data: () => ROWS,
    columns: COLUMNS,
    getRowId: (row) => row.id,
    enableRowSelection: true,
  });
  readonly selectedCount = signal<number | undefined>(undefined);
}

describe('TablePagination selected count', () => {
  const render = () => {
    TestBed.configureTestingModule({
      imports: [
        Host,
        TranslocoTestingModule.forRoot({
          langs: { en: { Of: 'of', RowsSelected: 'selected' } },
          translocoConfig: { defaultLang: 'en', availableLangs: ['en'] },
          preloadLangs: true,
        }),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    return fixture;
  };
  const footerText = (fixture: ReturnType<typeof render>): string =>
    (fixture.nativeElement.querySelector('span') as HTMLElement).textContent
      ?.replace(/\s+/g, ' ')
      .trim() ?? '';

  it('prints the bound selectedCount instead of the current-page selection', () => {
    const fixture = render();
    fixture.componentInstance.binding.selection.setIds(['a']);
    fixture.componentInstance.selectedCount.set(5);
    fixture.detectChanges();

    expect(footerText(fixture)).toBe('5 of 3 selected');
  });

  it('keeps the current-page selection count when selectedCount is unbound', () => {
    const fixture = render();
    fixture.componentInstance.binding.selection.setIds(['a', 'b']);
    fixture.detectChanges();

    expect(footerText(fixture)).toBe('2 of 3 selected');
  });
});
