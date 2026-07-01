import type { CellContext } from '@tanstack/angular-table';
import { buildReportColumns } from './build-report-columns';
import type { ReportColumnMeta } from './report-viewer.types';

/** Helper to call a column's cell function in tests without Angular bootstrapping. */
function callCell(col: ReturnType<typeof buildReportColumns>[number], value: unknown): unknown {
  const cellFn = col.cell as ((ctx: CellContext<unknown[], unknown>) => unknown) | undefined;
  if (!cellFn) throw new Error('cell is undefined');
  const fakeCtx = { getValue: () => value } as unknown as CellContext<unknown[], unknown>;
  return cellFn(fakeCtx);
}

describe('buildReportColumns', () => {
  // ── Alignment ──────────────────────────────────────────────────────────────

  describe('alignment', () => {
    it('dimension cell markup does NOT contain text-right (left-aligned by default)', () => {
      const meta: ReportColumnMeta[] = [
        { key: 'region', role: 'dimension', label: 'Region' },
        { key: 'category', role: 'dimension', label: 'Category' },
      ];
      const cols = buildReportColumns(meta);
      for (const col of cols) {
        const rendered = callCell(col, 'Spain');
        // Plain string — no text-right class applied
        expect(typeof rendered).toBe('string');
        expect(rendered as string).not.toContain('text-right');
      }
    });

    it('measure cell markup contains text-right (right-aligned)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'total', role: 'measure', label: 'Total' }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 42) as string;
      // The rendered HTML must have the right-align class so measures display right-aligned.
      // Fails if buildReportColumns reverts to plain text without alignment.
      expect(rendered).toContain('text-right');
    });

    it('measure column header is marked for right-alignment via meta.headerAlign', () => {
      const meta: ReportColumnMeta[] = [{ key: 'revenue', role: 'measure', label: 'Revenue' }];
      const cols = buildReportColumns(meta);
      const m = cols[0].meta as { headerAlign?: string };
      // data-table.component.ts adds [class.text-right]="isHeaderRightAligned()" when this is 'right'.
      expect(m?.headerAlign).toBe('right');
    });

    it('dimension column header has no headerAlign (left by default)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'region', role: 'dimension', label: 'Region' }];
      const cols = buildReportColumns(meta);
      const m = cols[0].meta as { headerAlign?: string };
      expect(m?.headerAlign).toBeUndefined();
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

    it('formats 0 as exactly "0" (not empty, not a different number)', () => {
      const meta: ReportColumnMeta[] = [{ key: 'count', role: 'measure', label: 'Count' }];
      const cols = buildReportColumns(meta);
      const rendered = callCell(cols[0], 0) as string;
      // Assert the exact formatted token so a bug producing '10' or '' would be caught.
      // Intl.NumberFormat('es-ES').format(0) === '0' — no grouping separator for a single digit.
      expect(rendered).toMatch(/^<span[^>]*>0<\/span>$/);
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
    it('uses the label field when present', () => {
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
});
