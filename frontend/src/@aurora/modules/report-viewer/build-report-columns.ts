import { flexRenderComponent } from '@tanstack/angular-table';
import { BooleanCell } from '../components/data-table/cells/boolean-cell.component';
import type { DataTableColumnDef } from '../components/data-table/types';
import type { ReportColumnMeta } from './report-viewer.types';

const esESFormatter = new Intl.NumberFormat('es-ES');

/**
 * Maps an array of `ReportColumnMeta` descriptors to `DataTableColumnDef[]`.
 *
 * Rules (spec T10):
 *  - Dimensions come first, measures last (regardless of input order).
 *  - Dimension cells: left-aligned, plain text.
 *  - Measure cells: right-aligned, es-ES locale number formatting + optional unit suffix,
 *    tabular-nums font variant.
 *  - Boolean cells: use `BooleanCell` flex-render component.
 *  - All columns are sortable and exportable.
 *
 * Alignment is carried in the cell HTML itself (`class="text-right"`) because
 * `data-table.component.ts` renders cell content via `[innerHTML]` and does not
 * read `meta.align`.  The `<th>` header is right-aligned via `meta.headerAlign`
 * which `data-table.component.ts` reads to add `text-right` to the `<th>` element.
 */
export function buildReportColumns(
  columnMetas: ReportColumnMeta[],
): DataTableColumnDef<unknown[]>[] {
  const dimensions = columnMetas.filter((m) => m.role === 'dimension');
  const measures = columnMetas.filter((m) => m.role === 'measure');
  const ordered = [...dimensions, ...measures];

  return ordered.map((meta, index) => {
    // The accessorKey is the array index (rows are unknown[][]).
    // We also need to find the index in the original ordered array to know the column index.
    const colIndex = columnMetas.indexOf(meta);
    const resolvedIndex = colIndex >= 0 ? colIndex : index;

    const label = meta.label ?? meta.key;
    const isDimension = meta.role === 'dimension';

    const base: DataTableColumnDef<unknown[]> = {
      id: meta.key,
      accessorKey: meta.key as never,
      accessorFn: (row) => row[resolvedIndex],
      label: () => label,
      sortable: true,
      exportable: true,
      meta: {
        role: meta.role,
        // headerAlign is read by data-table.component.ts to add text-right to <th>.
        headerAlign: isDimension ? undefined : 'right',
      },
    };

    if (meta.dataType === 'BOOLEAN') {
      return {
        ...base,
        cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
      };
    }

    if (isDimension) {
      return {
        ...base,
        cell: (info) => {
          const val = info.getValue<unknown>();
          if (val === null || val === undefined) return '';
          return String(val);
        },
      };
    }

    // Measure: es-ES numeric formatting, right-aligned via class on the wrapper span.
    const unit = meta.unit ?? '';
    return {
      ...base,
      cell: (info) => {
        const val = info.getValue<unknown>();
        if (val === null || val === undefined) return '';
        const num = typeof val === 'number' ? val : Number(val);
        if (isNaN(num)) return String(val);
        const formatted = esESFormatter.format(num);
        const inner = unit ? `${formatted} ${unit}` : formatted;
        return `<span class="block text-right" style="font-variant-numeric:tabular-nums">${inner}</span>`;
      },
    };
  });
}
