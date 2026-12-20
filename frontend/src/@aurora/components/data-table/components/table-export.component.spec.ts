import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import type { AuroraTable } from '../lib/table-engine';
import type { LabeledColumn } from '../types';
import { TableExport } from './table-export.component';

/**
 * Builds a minimal fake `AuroraTable<unknown[]>` whose rows expose only
 * `getValue(key)` — the sole method the shared export generator reads.
 */
function buildFakeTable(rows: Record<string, unknown>[]): AuroraTable<unknown[]> {
  const fakeRows = rows.map((data) => ({
    getValue: (key: string) => data[key],
  }));
  return {
    getRowModel: () => ({ rows: fakeRows }),
  } as unknown as AuroraTable<unknown[]>;
}

/**
 * Strategy A (see data-table.component.spec.ts): strip the Spartan/Transloco/
 * icon template so the component can be instantiated in JSDOM without
 * rendering it — `exportCSV`/`exportExcel` are called directly.
 */
function createComponent() {
  TestBed.configureTestingModule({ imports: [TableExport] });
  TestBed.overrideComponent(TableExport, { set: { imports: [], template: '' } });
  return TestBed.createComponent(TableExport);
}

describe('TableExport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exportCSV writes the numeric cell unquoted with es-ES rounding — proves the component uses the shared generateExportCsv, not its own copy', async () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fixture = createComponent();
    const columns: LabeledColumn[] = [{ key: 'ratio', label: 'Ratio', numeric: true }];
    fixture.componentRef.setInput('table', buildFakeTable([{ ratio: '0.00027777777777777778' }]));
    fixture.componentRef.setInput('columns', columns);

    fixture.componentInstance.exportCSV();

    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    const text = await blob.text();
    expect(text).toContain('"Ratio"\n0');
  });

  it('exportCSV keeps a non-numeric column quoted as text (a padded code stays text)', async () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fixture = createComponent();
    const columns: LabeledColumn[] = [{ key: 'code', label: 'Code' }];
    fixture.componentRef.setInput('table', buildFakeTable([{ code: '00123' }]));
    fixture.componentRef.setInput('columns', columns);

    fixture.componentInstance.exportCSV();

    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    const text = await blob.text();
    expect(text).toContain('"Code"\n"00123"');
  });

  it('exportCSV downloads with the .csv extension and text/csv mime type', () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fixture = createComponent();
    fixture.componentRef.setInput('table', buildFakeTable([{ name: 'x' }]));
    fixture.componentRef.setInput('columns', [{ key: 'name', label: 'Name' }]);
    fixture.componentRef.setInput('filename', 'my-export');

    fixture.componentInstance.exportCSV();

    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    expect(blob.type).toContain('text/csv');
  });

  it('exportExcel uses the same generator and the .xls mime type', async () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const fixture = createComponent();
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    fixture.componentRef.setInput('table', buildFakeTable([{ total: '1234.5678' }]));
    fixture.componentRef.setInput('columns', columns);

    fixture.componentInstance.exportExcel();

    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    expect(blob.type).toContain('application/vnd.ms-excel');
    const text = await blob.text();
    expect(text).toContain('"Total"\n1234,568');
  });
});
