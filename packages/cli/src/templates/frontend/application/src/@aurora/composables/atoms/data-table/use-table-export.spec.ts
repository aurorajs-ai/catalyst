import type { AuroraTable } from '../../../components/data-table/lib/table-engine';
import type { LabeledColumn } from '../../../components/data-table/types';
import { generateExportCsv, useTableExport } from './use-table-export';

/**
 * Builds a minimal fake `AuroraTable<unknown[]>` whose rows expose only
 * `getValue(key)` — the sole method `generateExportCsv` reads.
 */
function buildFakeTable(rows: Record<string, unknown>[]): AuroraTable<unknown[]> {
  const fakeRows = rows.map((data) => ({
    getValue: (key: string) => data[key],
  }));
  return {
    getRowModel: () => ({ rows: fakeRows }),
  } as unknown as AuroraTable<unknown[]>;
}

describe('generateExportCsv', () => {
  // ── Numeric columns: unquoted, es-ES rounded, no thousands grouping ────────

  it('rounds a long-decimal NUMERIC(*, *) string to at most 3 fraction digits, unquoted', () => {
    const columns: LabeledColumn[] = [{ key: 'ratio', label: 'Ratio', numeric: true }];
    const table = buildFakeTable([{ ratio: '0.00027777777777777778' }]);

    expect(generateExportCsv(table, columns)).toBe('"Ratio"\n0');
  });

  it('formats a numeric string with es-ES decimal comma and no thousands grouping, unquoted', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: '1234.5678' }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n1234,568');
  });

  it('formats a real number value the same way as an equivalent numeric string', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: 1234.5678 }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n1234,568');
  });

  it('drops trailing zeros (integer value renders with no decimal part)', () => {
    const columns: LabeledColumn[] = [{ key: 'count', label: 'Count', numeric: true }];
    const table = buildFakeTable([{ count: '42.000' }]);

    expect(generateExportCsv(table, columns)).toBe('"Count"\n42');
  });

  it('writes an empty cell (no quotes) for null in a numeric column', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: null }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n');
  });

  it('writes an empty cell (no quotes) for undefined in a numeric column', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: undefined }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n');
  });

  it('writes an empty cell (no quotes) for an empty string in a numeric column', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: '' }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n');
  });

  it('falls back to quoted text when a numeric column holds a non-numeric value', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: 'N/A' }]);

    expect(generateExportCsv(table, columns)).toBe('"Total"\n"N/A"');
  });

  // ── Non-numeric columns: unchanged quoted-text behaviour ────────────────────

  it('keeps a non-numeric column quoted as text, even when the value looks numeric (a padded code)', () => {
    const columns: LabeledColumn[] = [{ key: 'code', label: 'Code' }];
    const table = buildFakeTable([{ code: '00123' }]);

    expect(generateExportCsv(table, columns)).toBe('"Code"\n"00123"');
  });

  it('keeps quoting a null value as an empty quoted string for a non-numeric column (unchanged behavior)', () => {
    const columns: LabeledColumn[] = [{ key: 'name', label: 'Name' }];
    const table = buildFakeTable([{ name: null }]);

    expect(generateExportCsv(table, columns)).toBe('"Name"\n""');
  });

  it('escapes embedded quotes in a non-numeric text cell', () => {
    const columns: LabeledColumn[] = [{ key: 'name', label: 'Name' }];
    const table = buildFakeTable([{ name: 'He said "hi"' }]);

    expect(generateExportCsv(table, columns)).toBe('"Name"\n"He said ""hi"""');
  });

  // ── Mixed rows ───────────────────────────────────────────────────────────────

  it('mixes a numeric and a non-numeric column on the same row, separated by ;', () => {
    const columns: LabeledColumn[] = [
      { key: 'region', label: 'Region' },
      { key: 'total', label: 'Total', numeric: true },
    ];
    const table = buildFakeTable([{ region: 'Spain', total: '1234.5678' }]);

    expect(generateExportCsv(table, columns)).toBe('"Region";"Total"\n"Spain";1234,568');
  });

  it('header row always quotes labels regardless of the numeric flag', () => {
    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: 1 }]);

    const [header] = generateExportCsv(table, columns).split('\n');
    expect(header).toBe('"Total"');
  });
});

describe('useTableExport', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('exportCsv downloads a .csv file with the numeric cell unquoted and es-ES rounded — same generator as generateExportCsv', async () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const columns: LabeledColumn[] = [{ key: 'ratio', label: 'Ratio', numeric: true }];
    const table = buildFakeTable([{ ratio: '0.00027777777777777778' }]);

    useTableExport().exportCsv(table, columns, 'report');

    expect(clickSpy).toHaveBeenCalledTimes(1);
    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    expect(blob.type).toContain('text/csv');
    // Reads the actual blob content — a quoted-only generator would fail this
    // (it would produce `"0.00027777777777777778"` instead of the unquoted `0`),
    // and so would an unquoted but unrounded `0.00027777777777777778`.
    const text = await blob.text();
    expect(text.endsWith('"Ratio"\n0')).toBe(true);
  });

  it('exportXls downloads a .xls file with the numeric cell unquoted and es-ES rounded — same generator as generateExportCsv', async () => {
    const createObjectURLSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const columns: LabeledColumn[] = [{ key: 'total', label: 'Total', numeric: true }];
    const table = buildFakeTable([{ total: '1234.5678' }]);

    useTableExport().exportXls(table, columns, 'report');

    const blob = createObjectURLSpy.mock.calls[0][0] as Blob;
    expect(blob.type).toContain('application/vnd.ms-excel');
    // Reads the actual blob content — a quoted-only generator would fail this
    // (it would produce `"1234.5678"` instead of the unquoted, es-ES-rounded `1234,568`).
    const text = await blob.text();
    expect(text).toContain('"Total"\n1234,568');
  });
});
