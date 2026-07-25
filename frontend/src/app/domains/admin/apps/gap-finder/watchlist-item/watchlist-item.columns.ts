/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/watchlist-item.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderWatchlistItem } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getWatchlistItemStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderWatchlistItem>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.watchlist-item.RowId') ?? 'RowId',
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
      label: () => translator?.translate('gap-finder.watchlist-item.Company') ?? 'Company',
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
      label: () => translator?.translate('gap-finder.watchlist-item.Decision') ?? 'Decision',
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
      label: () => translator?.translate('gap-finder.watchlist-item.Status') ?? 'Status',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.watchlist-item.Status' } }),
    },
    {
      accessorKey: 'nextEarnings',
      id: 'nextEarnings',
      size: 140,
      label: () =>
        translator?.translate('gap-finder.watchlist-item.NextEarnings') ?? 'NextEarnings',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'notes',
      id: 'notes',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.watchlist-item.Notes') ?? 'Notes',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
