/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/position.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderPosition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getPositionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderPosition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.position.RowId') ?? 'RowId',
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
      label: () => translator?.translate('gap-finder.position.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.decision?.outcome ?? '',
      id: 'decision.outcome',
      size: 220,
      minSize: 140,
      relation: { association: 'decision' },
      label: () => translator?.translate('gap-finder.position.Decision') ?? 'Decision',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'status',
      id: 'status',
      size: 120,
      label: () => translator?.translate('gap-finder.position.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.position.Status' } }),
    },
    {
      accessorKey: 'openedAt',
      id: 'openedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.position.OpenedAt') ?? 'OpenedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'closedAt',
      id: 'closedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.position.ClosedAt') ?? 'ClosedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'exitReason',
      id: 'exitReason',
      size: 120,
      label: () => translator?.translate('gap-finder.position.ExitReason') ?? 'ExitReason',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.position.ExitReason' } }),
    },
    {
      accessorKey: 'exitKillCriterion',
      id: 'exitKillCriterion',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('gap-finder.position.ExitKillCriterion') ?? 'ExitKillCriterion',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'realizedPnl',
      id: 'realizedPnl',
      size: 100,
      label: () => translator?.translate('gap-finder.position.RealizedPnl') ?? 'RealizedPnl',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'realizedPnlPct',
      id: 'realizedPnlPct',
      size: 100,
      label: () => translator?.translate('gap-finder.position.RealizedPnlPct') ?? 'RealizedPnlPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'benchmarkSectorReturnPct',
      id: 'benchmarkSectorReturnPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.position.BenchmarkSectorReturnPct') ??
        'BenchmarkSectorReturnPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'benchmarkMarketReturnPct',
      id: 'benchmarkMarketReturnPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.position.BenchmarkMarketReturnPct') ??
        'BenchmarkMarketReturnPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'alphaVsSectorPct',
      id: 'alphaVsSectorPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.position.AlphaVsSectorPct') ?? 'AlphaVsSectorPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'alphaVsMarketPct',
      id: 'alphaVsMarketPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.position.AlphaVsMarketPct') ?? 'AlphaVsMarketPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
