/**
 * @aurora-catalyst-generated
 * @source cliter/reporting/report.aurora.yaml
 */
import { BooleanCell, DateCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ReportingReport } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getReportStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ReportingReport>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('reporting.report.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'definitionKey',
      id: 'definitionKey',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('reporting.report.DefinitionKey') ?? 'DefinitionKey',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'name',
      id: 'name',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('reporting.report.Name') ?? 'Name',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'description',
      id: 'description',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('reporting.report.Description') ?? 'Description',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.category?.name ?? '',
      id: 'category.name',
      size: 220,
      minSize: 140,
      relation: { association: 'category' },
      label: () => translator?.translate('reporting.report.ReportCategory') ?? 'ReportCategory',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'owner',
      id: 'owner',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('reporting.report.Owner') ?? 'Owner',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'updateFrequency',
      id: 'updateFrequency',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('reporting.report.UpdateFrequency') ?? 'UpdateFrequency',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'selection',
      id: 'selection',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('reporting.report.Selection') ?? 'Selection',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isSystem',
      id: 'isSystem',
      size: 100,
      label: () => translator?.translate('reporting.report.IsSystem') ?? 'IsSystem',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'visibility',
      id: 'visibility',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('reporting.report.Visibility') ?? 'Visibility',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lastRunAt',
      id: 'lastRunAt',
      size: 165,
      label: () => translator?.translate('reporting.report.LastRunAt') ?? 'LastRunAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(DateCell, { inputs: { kind: 'dateTime' } }),
    },
    {
      accessorKey: 'lastRowCount',
      id: 'lastRowCount',
      size: 100,
      label: () => translator?.translate('reporting.report.LastRowCount') ?? 'LastRowCount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) =>
        (row.favorites ?? [])
          .map((favorite) => favorite?.email)
          .filter(Boolean)
          .join(', '),
      id: 'favorites.email',
      size: 220,
      minSize: 140,
      relation: { association: 'favorites' },
      label: () => translator?.translate('reporting.report.Favorites') ?? 'Favorites',
      header: () => translator?.translate('reporting.report.Favorites') ?? 'Favorites',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
