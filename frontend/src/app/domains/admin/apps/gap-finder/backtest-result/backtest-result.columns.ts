/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/backtest-result.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderBacktestResult } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getBacktestResultStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderBacktestResult>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.backtest-result.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.backtestRun?.engineVersion ?? '',
      id: 'backtestRun.engineVersion',
      size: 220,
      minSize: 140,
      relation: { association: 'backtestRun' },
      label: () => translator?.translate('gap-finder.backtest-result.BacktestRun') ?? 'BacktestRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'asOf',
      id: 'asOf',
      size: 140,
      label: () => translator?.translate('gap-finder.backtest-result.AsOf') ?? 'AsOf',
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
      label: () => translator?.translate('gap-finder.backtest-result.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'verdict',
      id: 'verdict',
      size: 120,
      label: () => translator?.translate('gap-finder.backtest-result.Verdict') ?? 'Verdict',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.backtest-result.Verdict' } }),
    },
    {
      accessorKey: 'compositeScore',
      id: 'compositeScore',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.backtest-result.CompositeScore') ?? 'CompositeScore',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fwdReturn6M',
      id: 'fwdReturn6M',
      size: 100,
      label: () => translator?.translate('gap-finder.backtest-result.FwdReturn6M') ?? 'FwdReturn6M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fwdReturn12M',
      id: 'fwdReturn12M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.backtest-result.FwdReturn12M') ?? 'FwdReturn12M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fwdReturn24M',
      id: 'fwdReturn24M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.backtest-result.FwdReturn24M') ?? 'FwdReturn24M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sectorReturn12M',
      id: 'sectorReturn12M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.backtest-result.SectorReturn12M') ?? 'SectorReturn12M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'marketReturn12M',
      id: 'marketReturn12M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.backtest-result.MarketReturn12M') ?? 'MarketReturn12M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getBacktestResultEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderBacktestResult>[] =>
  getBacktestResultStandaloneColumns(properties).filter(
    (c) => c.id !== 'backtestRun.engineVersion',
  );
