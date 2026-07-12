/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/analyst-estimate.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderAnalystEstimate } from '@src/src/app/aurora.types';

export const getAnalystEstimateStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderAnalystEstimate>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.analyst-estimate.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.company?.ticker ?? '',
      id: 'company.ticker',
      size: 220,
      minSize: 140,
      relation: { association: 'company' },
      label: () => translator?.translate('gap-finder.analyst-estimate.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'targetFiscalYear',
      id: 'targetFiscalYear',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.TargetFiscalYear') ?? 'TargetFiscalYear',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'estimateDate',
      id: 'estimateDate',
      size: 140,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.EstimateDate') ?? 'EstimateDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'revenueEstimate',
      id: 'revenueEstimate',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.RevenueEstimate') ?? 'RevenueEstimate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'epsEstimate',
      id: 'epsEstimate',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.EpsEstimate') ?? 'EpsEstimate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'revenueEstimateHigh',
      id: 'revenueEstimateHigh',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.RevenueEstimateHigh') ??
        'RevenueEstimateHigh',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'revenueEstimateLow',
      id: 'revenueEstimateLow',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.RevenueEstimateLow') ??
        'RevenueEstimateLow',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'analystCount',
      id: 'analystCount',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.analyst-estimate.AnalystCount') ?? 'AnalystCount',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'source',
      id: 'source',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.analyst-estimate.Source') ?? 'Source',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
