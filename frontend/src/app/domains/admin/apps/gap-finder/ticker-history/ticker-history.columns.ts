/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ticker-history.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderTickerHistory } from '@src/src/app/aurora.types';

export const getTickerHistoryStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderTickerHistory>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.ticker-history.RowId') ?? 'RowId',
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
      label: () => translator?.translate('gap-finder.ticker-history.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ticker',
      id: 'ticker',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ticker-history.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'validFrom',
      id: 'validFrom',
      size: 140,
      label: () => translator?.translate('gap-finder.ticker-history.ValidFrom') ?? 'ValidFrom',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'validTo',
      id: 'validTo',
      size: 140,
      label: () => translator?.translate('gap-finder.ticker-history.ValidTo') ?? 'ValidTo',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getTickerHistoryEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderTickerHistory>[] =>
  getTickerHistoryStandaloneColumns(properties).filter((c) => c.id !== 'company.ticker');
