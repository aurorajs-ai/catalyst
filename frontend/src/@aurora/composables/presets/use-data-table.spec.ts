import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { auroraTableFeatures } from '../../components/data-table/lib/table-engine';
import type { DataTableColumnDef } from '../../components/data-table/types';
import { useDataTable } from './use-data-table';

interface Row {
  id: string;
  name: string;
}

const COLUMNS: DataTableColumnDef<Row>[] = [
  { id: 'name', accessorKey: 'name', sortable: true },
  { id: 'tag', accessorKey: 'id', sticky: 'left' },
];

function build(config: Partial<Parameters<typeof useDataTable<Row>>[0]> = {}) {
  return TestBed.runInInjectionContext(() =>
    useDataTable<Row>({
      data: () => [
        { id: '2', name: 'b' },
        { id: '1', name: 'a' },
      ],
      columns: COLUMNS,
      getRowId: (row) => row.id,
      ...config,
    }),
  );
}

// `useDataTable` reads Transloco's language signals to refresh translated headers.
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

describe('useDataTable', () => {
  it('builds the table with the shared feature set of the facade', () => {
    const { table } = build();

    // The engine adds its core features to the set, so compare what the facade declares.
    expect(table.options.features).toMatchObject(auroraTableFeatures);
  });

  it('resolves a sorting updater function and delivers the value to the sort atom', () => {
    const onSortingChange = vi.fn();
    const { table, sort } = build({ onSortingChange });

    table.setSorting((old) => [...old, { id: 'name', desc: true }]);

    expect(sort.state()).toEqual([{ id: 'name', desc: true }]);
    expect(onSortingChange).toHaveBeenCalledWith([{ id: 'name', desc: true }]);
  });

  it('accepts a sorting value as well as an updater', () => {
    const { table, sort } = build();

    table.setSorting([{ id: 'name', desc: false }]);

    expect(sort.state()).toEqual([{ id: 'name', desc: false }]);
  });

  it('sorts client-side rows by the sorted row model of the feature set', () => {
    const { table } = build();

    table.setSorting([{ id: 'name', desc: false }]);
    // The controlled sorting reaches the engine through the options effect.
    TestBed.tick();

    expect(table.getRowModel().rows.map((row) => row.original.name)).toEqual(['a', 'b']);
  });

  it('sorts text with the registered alphanumeric function, not the basic fallback', () => {
    // `basic` would compare the strings as they are and put 'item10' first.
    const { table } = build({
      data: () => [
        { id: '1', name: 'item10' },
        { id: '2', name: 'item2' },
      ],
    });

    table.setSorting([{ id: 'name', desc: false }]);
    TestBed.tick();

    expect(table.getRowModel().rows.map((row) => row.original.name)).toEqual(['item2', 'item10']);
  });

  it('seeds the pinning atom from the declared sticky columns as start and end', () => {
    const { table, columnPinning } = build();

    expect(columnPinning.state()).toEqual({ start: ['tag'], end: [] });
    expect(table.getColumn('tag')?.getIsPinned()).toBe('start');
  });

  it('resolves a pinning updater function into the pinning atom', () => {
    const { table, columnPinning } = build();

    table.getColumn('name')?.pin('end');

    expect(columnPinning.state()).toEqual({ start: ['tag'], end: ['name'] });
  });
});
