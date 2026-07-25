/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/investment-idea.aurora.yaml
 */
import { BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderInvestmentIdea } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getInvestmentIdeaStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderInvestmentIdea>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.investment-idea.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ticker',
      id: 'ticker',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.investment-idea.Ticker') ?? 'Ticker',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'source',
      id: 'source',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.investment-idea.Source') ?? 'Source',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'investor',
      id: 'investor',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.investment-idea.Investor') ?? 'Investor',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'action',
      id: 'action',
      size: 120,
      label: () => translator?.translate('gap-finder.investment-idea.Action') ?? 'Action',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.investment-idea.Action' } }),
    },
    {
      accessorKey: 'capturedAt',
      id: 'capturedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.investment-idea.CapturedAt') ?? 'CapturedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'raw',
      id: 'raw',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.investment-idea.Raw') ?? 'Raw',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isStudied',
      id: 'isStudied',
      size: 100,
      label: () => translator?.translate('gap-finder.investment-idea.IsStudied') ?? 'IsStudied',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'discardCategory',
      id: 'discardCategory',
      size: 120,
      label: () =>
        translator?.translate('gap-finder.investment-idea.DiscardCategory') ?? 'DiscardCategory',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'gap-finder.investment-idea.DiscardCategory' },
        }),
    },
    {
      accessorKey: 'discardComment',
      id: 'discardComment',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('gap-finder.investment-idea.DiscardComment') ?? 'DiscardComment',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'discardedAt',
      id: 'discardedAt',
      size: 140,
      label: () => translator?.translate('gap-finder.investment-idea.DiscardedAt') ?? 'DiscardedAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
