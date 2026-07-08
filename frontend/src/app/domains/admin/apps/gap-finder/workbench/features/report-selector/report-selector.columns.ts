/**
 * Column subset for the report-selector table (spec `report-verdict-header`) — hand-written, NOT
 * the CLI-generated `study.columns.ts` (that module's full ~30-column set edits a study; this one
 * only lets an analyst PICK one to open its V3 report). Ticker + company name (both via the
 * `company` relation), verdict, and studyDate: the four fields an analyst scans to find a report.
 *
 * Every cell here is the SAME plain-string renderer the generated `study.columns.ts` and
 * `key-value.columns.ts` use for their own relation/enum/date columns (`` `${info.getValue<string>()
 * ?? ''}` ``) — no bespoke label map or client-side date formatting; calqued, not reinvented.
 *
 * Reuses `getRelationsNode` from `catalyst-data-table-management` the same way `study.columns.ts`
 * does — `company.ticker`/`company.name` declare `relation: { association: 'company' }` so the
 * resolver's `getRelationsNode(getReportSelectorColumns())` eager-loads it (memory
 * `graphql_fields_vs_sequelize_include`: the field selection alone does NOT trigger the eager-load).
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderStudy } from '@src/src/app/aurora.types';

export const getReportSelectorColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderStudy>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorFn: (row) => row.company?.ticker ?? '',
      id: 'company.ticker',
      size: 120,
      relation: { association: 'company' },
      label: () => translator?.translate('gap-finder.company.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.company?.name ?? '',
      id: 'company.name',
      size: 260,
      minSize: 160,
      relation: { association: 'company' },
      label: () => translator?.translate('gap-finder.company.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'verdict',
      id: 'verdict',
      size: 180,
      label: () => translator?.translate('gap-finder.study.Verdict') ?? 'Verdict',
      sortable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'studyDate',
      id: 'studyDate',
      size: 140,
      label: () => translator?.translate('gap-finder.study.StudyDate') ?? 'StudyDate',
      sortable: true,
      filterable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
