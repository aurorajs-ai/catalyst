/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting/report-category.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ReportingReportCategory } from '@src/src/app/aurora.types';

export const getReportCategoryStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ReportingReportCategory>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('reporting.report-category.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('reporting.report-category.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'color',
      id: 'color',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('reporting.report-category.Color') ?? 'Color',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
