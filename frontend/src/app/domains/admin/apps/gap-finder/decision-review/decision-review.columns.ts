/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision-review.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderDecisionReview } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getDecisionReviewStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderDecisionReview>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.decision-review.RowId') ?? 'RowId',
      sortable: true,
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
      label: () => translator?.translate('gap-finder.decision-review.Decision') ?? 'Decision',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'horizonMonths',
      id: 'horizonMonths',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision-review.HorizonMonths') ?? 'HorizonMonths',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'assetReturnPct',
      id: 'assetReturnPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision-review.AssetReturnPct') ?? 'AssetReturnPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sectorReturnPct',
      id: 'sectorReturnPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision-review.SectorReturnPct') ?? 'SectorReturnPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'marketReturnPct',
      id: 'marketReturnPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision-review.MarketReturnPct') ?? 'MarketReturnPct',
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
        translator?.translate('gap-finder.decision-review.AlphaVsSectorPct') ?? 'AlphaVsSectorPct',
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
        translator?.translate('gap-finder.decision-review.AlphaVsMarketPct') ?? 'AlphaVsMarketPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'rangeReached',
      id: 'rangeReached',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision-review.RangeReached') ?? 'RangeReached',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'computedAt',
      id: 'computedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.decision-review.ComputedAt') ?? 'ComputedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getDecisionReviewEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderDecisionReview>[] =>
  getDecisionReviewStandaloneColumns(properties).filter((c) => c.id !== 'decision.outcome');
