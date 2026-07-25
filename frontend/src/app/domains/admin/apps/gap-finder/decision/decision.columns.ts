/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/decision.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderDecision } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getDecisionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderDecision>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.decision.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.study?.studyDate ?? '',
      id: 'study.studyDate',
      size: 220,
      minSize: 140,
      relation: { association: 'study' },
      label: () => translator?.translate('gap-finder.decision.Study') ?? 'Study',
      sortable: true,
      searchable: true,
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
      label: () => translator?.translate('gap-finder.decision.Company') ?? 'Company',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'outcome',
      id: 'outcome',
      size: 120,
      label: () => translator?.translate('gap-finder.decision.Outcome') ?? 'Outcome',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.decision.Outcome' } }),
    },
    {
      accessorKey: 'comment',
      id: 'comment',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.decision.Comment') ?? 'Comment',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'discardCategory',
      id: 'discardCategory',
      size: 120,
      label: () =>
        translator?.translate('gap-finder.decision.DiscardCategory') ?? 'DiscardCategory',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'gap-finder.decision.DiscardCategory' },
        }),
    },
    {
      accessorKey: 'waitKind',
      id: 'waitKind',
      size: 120,
      label: () => translator?.translate('gap-finder.decision.WaitKind') ?? 'WaitKind',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, { inputs: { prefix: 'gap-finder.decision.WaitKind' } }),
    },
    {
      accessorKey: 'interestPriceLow',
      id: 'interestPriceLow',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision.InterestPriceLow') ?? 'InterestPriceLow',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'interestPriceHigh',
      id: 'interestPriceHigh',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision.InterestPriceHigh') ?? 'InterestPriceHigh',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ownThesis',
      id: 'ownThesis',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.decision.OwnThesis') ?? 'OwnThesis',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'killCriteria',
      id: 'killCriteria',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.decision.KillCriteria') ?? 'KillCriteria',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'priceAtDecision',
      id: 'priceAtDecision',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.decision.PriceAtDecision') ?? 'PriceAtDecision',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'benchmarkSector',
      id: 'benchmarkSector',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('gap-finder.decision.BenchmarkSector') ?? 'BenchmarkSector',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'benchmarkMarket',
      id: 'benchmarkMarket',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('gap-finder.decision.BenchmarkMarket') ?? 'BenchmarkMarket',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
