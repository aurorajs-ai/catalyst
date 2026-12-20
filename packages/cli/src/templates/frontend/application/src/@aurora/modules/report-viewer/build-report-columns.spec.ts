import type { AuroraCellContext } from '../../components/data-table/lib/table-engine';
import { buildReportColumns } from './build-report-columns';
import { provideReportCellRenderer } from './report-cell-renderer.registry';
import type { ColumnDisplay, ReportColumnMeta } from './report-viewer.types';

/** Helper to call a column's cell function in tests without Angular bootstrapping. */
function callCell(col: ReturnType<typeof buildReportColumns>[number], value: unknown): unknown {
  const cellFn = col.cell as ((ctx: AuroraCellContext<unknown[]>) => unknown) | undefined;
  if (!cellFn) throw new Error('cell is undefined');
  const fakeCtx = { getValue: () => value } as unknown as AuroraCellContext<unknown[]>;
  return cellFn(fakeCtx);
}

describe('buildReportColumns', () => {
  // ── Alignment ──────────────────────────────────────────────────────────────

  describe('alignment', () => {
    it('dimension colDef has no align set (left-aligned by default)', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'region', role: 'dimension', label: 'Region' },
        { key: 'category', role: 'dimension', label: 'Category' },
      ];
      const cols = buildReportColumns(meta);
      for (const col of cols) {
        // align is undefined — component defaults to left alignment when unset
        expect((col as { align?: string }).align).toBeUndefined();
      }
    });

    it('measure colDef has align: "right" (right-aligned via column property)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure', label: 'Total' }];
      const cols = buildReportColumns(meta);
      // Alignment is now delegated to the component via colDef.align — no markup hack.
      expect((cols[0] as { align?: string }).align).toBe('right');
    });

    it('buildReportColumns does not set meta.headerAlign (alignment rides on colDef.align; meta.headerAlign stays available as a lower-level override)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'revenue', role: 'measure', label: 'Revenue' }];
      const cols = buildReportColumns(meta);
      // Verifies the old meta.headerAlign path was not revived — header alignment now
      // rides solely on colDef.align (read by data-table.component.ts on the inner <div>).
      expect((cols[0].meta as { headerAlign?: string })?.headerAlign).toBeUndefined();
    });

    it('dimension colDef has align absent (left by default)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', label: 'Region' }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { align?: string }).align).toBeUndefined();
    });
  });

  // ── Ordering ───────────────────────────────────────────────────────────────

  describe('ordering', () => {
    it('dimensions come first, measures last regardless of input order', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'amount', role: 'measure', label: 'Amount' },
        { key: 'region', role: 'dimension', label: 'Region' },
        { key: 'count', role: 'measure', label: 'Count' },
        { key: 'category', role: 'dimension', label: 'Category' },
      ];
      const cols = buildReportColumns(meta);
      // first two: dimensions
      expect((cols[0].meta as { role: string }).role).toBe('dimension');
      expect((cols[1].meta as { role: string }).role).toBe('dimension');
      // last two: measures
      expect((cols[2].meta as { role: string }).role).toBe('measure');
      expect((cols[3].meta as { role: string }).role).toBe('measure');
    });
  });

  // ── es-ES number formatting ────────────────────────────────────────────────

  describe('es-ES number formatting for measures', () => {
    it('formats numbers with es-ES thousands separator (dot as group separator)', () => {
      // es-ES uses dot as thousands separator for numbers >= 10,000.
      // 18420 → '18.420' in es-ES; this verifies the dot-separated grouping.
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure', label: 'Total' }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 18420) as string;
      expect(rendered).toContain('18.420');
    });

    it('appends unit suffix when present', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'revenue', role: 'measure', label: 'Revenue', unit: '€' },
      ];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 5000) as string;
      expect(rendered).toContain('€');
    });

    it('formats 0 as exactly "0" wrapped in a tabular-nums span (not empty, not a different number)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'count', role: 'measure', label: 'Count' }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 0) as string;
      // Assert the exact formatted token so a bug producing '10' or '' would be caught.
      // Intl.NumberFormat('es-ES').format(0) === '0' — no grouping separator for a single digit.
      // The span carries tabular-nums; text-right alignment is now the component's responsibility.
      expect(rendered).toMatch(/^<span[^>]*>0<\/span>$/);
      expect(rendered).toContain('tabular-nums');
    });
  });

  // ── Column count ───────────────────────────────────────────────────────────

  describe('column count', () => {
    it('returns one column per ColumnMeta entry', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'a', role: 'dimension' },
        { key: 'b', role: 'dimension' },
        { key: 'c', role: 'measure' },
      ];
      expect(buildReportColumns(meta)).toHaveLength(3);
    });

    it('returns empty array for empty input', () => {
      expect(buildReportColumns([])).toHaveLength(0);
    });
  });

  // ── Column IDs ────────────────────────────────────────────────────────────

  describe('column ids', () => {
    it('uses the ColumnMeta key as column id and accessorKey', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension' }];
      const cols = buildReportColumns(meta);
      expect(cols[0].id).toBe('region');
      expect((cols[0] as { accessorKey?: string }).accessorKey).toBe('region');
    });
  });

  // ── Label fallback ─────────────────────────────────────────────────────────

  describe('label fallback', () => {
    it('uses the label field when present (meta.label fallback)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', label: 'Región' }];
      const cols = buildReportColumns(meta);
      const labelFn = cols[0].label;
      const label = typeof labelFn === 'function' ? labelFn() : labelFn;
      expect(label).toBe('Región');
    });

    it('falls back to key when label is absent', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension' }];
      const cols = buildReportColumns(meta);
      const labelFn = cols[0].label;
      const label = typeof labelFn === 'function' ? labelFn() : labelFn;
      expect(label).toBe('region');
    });

    it('uses display.label as the highest-priority header source', () => {
      // display.label > meta.label > meta.key
      const meta: ReportColumnMeta[] = [
        {
          key: 'role_name',
          role: 'dimension',
          label: 'OldLabel',
          display: { label: 'Rol' },
        },
      ];
      const cols = buildReportColumns(meta);
      const labelFn = cols[0].label;
      const label = typeof labelFn === 'function' ? labelFn() : labelFn;
      expect(label).toBe('Rol');
    });

    it('falls back to meta.label when display.label is absent', () => {
      const meta: ReportColumnMeta[] = [
        {
          key: 'role_name',
          role: 'dimension',
          label: 'Rol (fallback)',
          display: { sortable: false },
        },
      ];
      const cols = buildReportColumns(meta);
      const labelFn = cols[0].label;
      const label = typeof labelFn === 'function' ? labelFn() : labelFn;
      expect(label).toBe('Rol (fallback)');
    });
  });

  // ── Sortable ──────────────────────────────────────────────────────────────

  describe('sortable', () => {
    it('all columns are sortable by default', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'region', role: 'dimension' },
        { key: 'amount', role: 'measure' },
      ];
      const cols = buildReportColumns(meta);
      for (const col of cols) {
        expect((col as { sortable?: boolean }).sortable).toBe(true);
      }
    });
  });

  // ── Display hints (D3 / D5) ───────────────────────────────────────────────

  describe('display data hints applied to DataTableColumnDef', () => {
    it('applies size and minSize from display config', () => {
      const display: ColumnDisplay = { size: 160, minSize: 120 };
      const meta: ReportColumnMeta[] = [{ key: 'amount', role: 'measure', display }];
      const cols = buildReportColumns(meta);
      const col = cols[0] as { size?: number; minSize?: number };
      expect(col.size).toBe(160);
      expect(col.minSize).toBe(120);
    });

    it('applies sortable: false from display config', () => {
      const display: ColumnDisplay = { sortable: false };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { sortable?: boolean }).sortable).toBe(false);
    });

    it.each([true, false])('does not copy filterable: %s from display config', (filterable) => {
      const display: ColumnDisplay = { filterable };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      expect(cols[0]).not.toHaveProperty('filterable');
    });

    it('applies exportable: false from display config', () => {
      const display: ColumnDisplay = { exportable: false };
      const meta: ReportColumnMeta[] = [{ key: 'amount', role: 'measure', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { exportable?: boolean }).exportable).toBe(false);
    });

    it('applies searchable: true from display config', () => {
      const display: ColumnDisplay = { searchable: true };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { searchable?: boolean }).searchable).toBe(true);
    });

    it('applies searchable: false from display config', () => {
      const display: ColumnDisplay = { searchable: false };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { searchable?: boolean }).searchable).toBe(false);
    });

    it('leaves searchable undefined when not declared in display', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension' }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { searchable?: boolean }).searchable).toBeUndefined();
    });

    it('applies align: right to colDef.align for a dimension (no bespoke markup)', () => {
      const display: ColumnDisplay = { align: 'right' };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      // Alignment is delegated to the component via colDef.align — no <span class="block text-right"> wrapper.
      expect((cols[0] as { align?: string }).align).toBe('right');
      const rendered = callCell(cols[0], 'Spain') as string;
      expect(rendered).not.toContain('block text-right');
    });

    it('applies align: left — colDef.align is undefined for a measure with explicit left (left is the unset default)', () => {
      const display: ColumnDisplay = { align: 'left' };
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { align?: string }).align).toBeUndefined();
    });

    it('absent display produces same role-based column as before (D5 backward compat)', () => {
      const withDisplay: ReportColumnMeta[] = [
        { key: 'total', role: 'measure', display: undefined },
      ];
      const withoutDisplay: ReportColumnMeta[] = [{ key: 'total', role: 'measure' }];
      const colsWith = buildReportColumns(withDisplay);
      const colsWithout = buildReportColumns(withoutDisplay);
      // Both must produce the same sortable/exportable/size defaults
      expect((colsWith[0] as { sortable?: boolean }).sortable).toBe(
        (colsWithout[0] as { sortable?: boolean }).sortable,
      );
      expect((colsWith[0] as { size?: number }).size).toBe(
        (colsWithout[0] as { size?: number }).size,
      );
    });
  });

  // ── columnType cell renderer (D3) ─────────────────────────────────────────

  describe('columnType selects cell renderer with role fallback', () => {
    it('columnType BOOLEAN renders a flexRenderComponent (not a plain string)', () => {
      const display: ColumnDisplay = { columnType: 'BOOLEAN' };
      const meta: ReportColumnMeta[] = [{ key: 'is_active', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      // flexRenderComponent returns an object (component factory), not a string
      const rendered = callCell(cols[0], true);
      expect(typeof rendered).toBe('object');
      expect(rendered).not.toBeNull();
    });

    it('columnType NUMBER sets colDef.align: "right" and renders tabular-nums cell for a dimension', () => {
      const display: ColumnDisplay = { columnType: 'NUMBER' };
      const meta: ReportColumnMeta[] = [{ key: 'score', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      // Alignment is now via colDef.align — no text-right class in cell markup.
      expect((cols[0] as { align?: string }).align).toBe('right');
      // Use 18420 — same value the existing measure test uses; es-ES formats it as '18.420'.
      const rendered = callCell(cols[0], 18420) as string;
      expect(rendered).not.toContain('text-right');
      expect(rendered).toContain('tabular-nums');
      // es-ES: 18420 → '18.420' (5-digit number, always grouped)
      expect(rendered).toContain('18.420');
    });

    it('absent display.columnType falls back to role-based rendering (D5)', () => {
      // Dimension without columnType → plain text
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension' }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 'Spain');
      expect(rendered).toBe('Spain');
    });

    it('measure without display keeps right-aligned rendering via colDef.align (D5)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure' }];
      const cols = buildReportColumns(meta);
      // Alignment is now via colDef.align — no text-right class in cell markup.
      expect((cols[0] as { align?: string }).align).toBe('right');
      const rendered = callCell(cols[0], 42) as string;
      expect(rendered).not.toContain('text-right');
      expect(rendered).toContain('tabular-nums');
    });
  });

  // ── cellRenderer registry (D4) ────────────────────────────────────────────

  describe('cellRenderer key resolved via registry', () => {
    it('uses a registered renderer when the key matches', () => {
      const sentinelValue = { __sentinel: 'custom-renderer' };
      provideReportCellRenderer('testBadge', () => sentinelValue);

      const display: ColumnDisplay = { cellRenderer: 'testBadge' };
      const meta: ReportColumnMeta[] = [{ key: 'status', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 'active');
      expect(rendered).toBe(sentinelValue);
    });

    it('falls back to columnType renderer when cellRenderer key is not registered', () => {
      const display: ColumnDisplay = { cellRenderer: 'unregisteredKey', columnType: 'NUMBER' };
      const meta: ReportColumnMeta[] = [{ key: 'score', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      // Should use NUMBER renderer (numeric, tabular-nums), not throw.
      // Alignment is via colDef.align, not cell markup.
      expect((cols[0] as { align?: string }).align).toBe('right');
      const rendered = callCell(cols[0], 42) as string;
      expect(rendered).not.toContain('text-right');
      expect(rendered).toContain('tabular-nums');
    });

    it('falls back to role renderer when both cellRenderer and columnType are absent', () => {
      const display: ColumnDisplay = { cellRenderer: 'alsoUnregistered' };
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      // Should produce plain string (dimension role renderer), not throw
      const rendered = callCell(cols[0], 'Spain');
      expect(rendered).toBe('Spain');
    });
  });

  // ── numeric flag for the CSV/XLS export generator ─────────────────────────
  //
  // The export generator (generateExportCsv) needs to know which columns hold
  // a genuine NUMBER so it can write them unquoted and es-ES rounded instead
  // of quoted text. This flag must track exactly the same decision buildCellFn
  // already makes for the on-screen numeric cell.

  describe('numeric flag', () => {
    it('marks a measure column (no display) as numeric', () => {
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure', label: 'Total' }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { numeric?: boolean }).numeric).toBe(true);
    });

    it('does not mark a dimension column (no display) as numeric', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', label: 'Region' }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { numeric?: boolean }).numeric).toBeUndefined();
    });

    it('marks a dimension with display.columnType NUMBER as numeric (columnType overrides role)', () => {
      const display: ColumnDisplay = { columnType: 'NUMBER' };
      const meta: ReportColumnMeta[] = [{ key: 'score', role: 'dimension', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { numeric?: boolean }).numeric).toBe(true);
    });

    it('does not mark a measure with display.columnType BOOLEAN as numeric (columnType overrides role)', () => {
      const display: ColumnDisplay = { columnType: 'BOOLEAN' };
      const meta: ReportColumnMeta[] = [{ key: 'is_flagged', role: 'measure', display }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { numeric?: boolean }).numeric).toBeUndefined();
    });

    it('does not mark a measure column with dataType BOOLEAN as numeric (role fallback)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'is_paid', role: 'measure', dataType: 'BOOLEAN' }];
      const cols = buildReportColumns(meta);
      expect((cols[0] as { numeric?: boolean }).numeric).toBeUndefined();
    });
  });
});
