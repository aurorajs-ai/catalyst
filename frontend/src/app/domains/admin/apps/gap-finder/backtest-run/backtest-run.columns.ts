/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-run.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderBacktestRun } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getBacktestRunStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderBacktestRun>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.backtest-run.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'engineVersion',
      id: 'engineVersion',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('gap-finder.backtest-run.EngineVersion') ?? 'EngineVersion',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'universe',
      id: 'universe',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.backtest-run.Universe') ?? 'Universe',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'periodStart',
      id: 'periodStart',
      size: 140,
      label: () => translator?.translate('gap-finder.backtest-run.PeriodStart') ?? 'PeriodStart',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'periodEnd',
      id: 'periodEnd',
      size: 140,
      label: () => translator?.translate('gap-finder.backtest-run.PeriodEnd') ?? 'PeriodEnd',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'rebalance',
      id: 'rebalance',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.backtest-run.Rebalance') ?? 'Rebalance',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'params',
      id: 'params',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.backtest-run.Params') ?? 'Params',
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
      label: () => translator?.translate('gap-finder.backtest-run.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.backtest-run.Status' } }),
    },
    {
      accessorKey: 'currentStep',
      id: 'currentStep',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.backtest-run.CurrentStep') ?? 'CurrentStep',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'error',
      id: 'error',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.backtest-run.Error') ?? 'Error',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'startedAt',
      id: 'startedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.backtest-run.StartedAt') ?? 'StartedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'finishedAt',
      id: 'finishedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.backtest-run.FinishedAt') ?? 'FinishedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
