/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/market-share.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderMarketShare } from '@src/src/app/aurora.types';

export const getMarketShareStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderMarketShare>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.market-share.RowId') ?? 'RowId',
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
      label: () => translator?.translate('gap-finder.market-share.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'peerGroupHash',
      id: 'peerGroupHash',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('gap-finder.market-share.PeerGroupHash') ?? 'PeerGroupHash',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fiscalYear',
      id: 'fiscalYear',
      size: 100,
      label: () => translator?.translate('gap-finder.market-share.FiscalYear') ?? 'FiscalYear',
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
        translator?.translate('gap-finder.market-share.EngineVersion') ?? 'EngineVersion',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'revenueSharePct',
      id: 'revenueSharePct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.market-share.RevenueSharePct') ?? 'RevenueSharePct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
