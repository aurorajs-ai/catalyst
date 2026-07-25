/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/sentiment-snapshot.aurora.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderSentimentSnapshot } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getSentimentSnapshotStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderSentimentSnapshot>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'scope',
      id: 'scope',
      size: 120,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.Scope') ?? 'Scope',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'gap-finder.sentiment-snapshot.Scope' },
        }),
    },
    {
      accessorKey: 'scopeKey',
      id: 'scopeKey',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.ScopeKey') ?? 'ScopeKey',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'snapshotDate',
      id: 'snapshotDate',
      size: 140,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.SnapshotDate') ?? 'SnapshotDate',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'vix',
      id: 'vix',
      size: 100,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.Vix') ?? 'Vix',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'vixTermRatio',
      id: 'vixTermRatio',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.VixTermRatio') ?? 'VixTermRatio',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'putCall',
      id: 'putCall',
      size: 100,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.PutCall') ?? 'PutCall',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'aaiiSpread',
      id: 'aaiiSpread',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.AaiiSpread') ?? 'AaiiSpread',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'hySpread',
      id: 'hySpread',
      size: 100,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.HySpread') ?? 'HySpread',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'breadthPctAbove200Ma',
      id: 'breadthPctAbove200Ma',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.BreadthPctAbove200Ma') ??
        'BreadthPctAbove200Ma',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'relStrength3M',
      id: 'relStrength3M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.RelStrength3M') ?? 'RelStrength3M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'etfFlows1M',
      id: 'etfFlows1M',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.EtfFlows1M') ?? 'EtfFlows1M',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'newsSentiment',
      id: 'newsSentiment',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.NewsSentiment') ?? 'NewsSentiment',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'socialBullRatio',
      id: 'socialBullRatio',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.SocialBullRatio') ?? 'SocialBullRatio',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'mentionVolume',
      id: 'mentionVolume',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.MentionVolume') ?? 'MentionVolume',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'shortInterestPct',
      id: 'shortInterestPct',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.ShortInterestPct') ??
        'ShortInterestPct',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'daysToCover',
      id: 'daysToCover',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.DaysToCover') ?? 'DaysToCover',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'ivRank',
      id: 'ivRank',
      size: 100,
      label: () => translator?.translate('gap-finder.sentiment-snapshot.IvRank') ?? 'IvRank',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'revisionRatio',
      id: 'revisionRatio',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.RevisionRatio') ?? 'RevisionRatio',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'insiderNetBuys',
      id: 'insiderNetBuys',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.InsiderNetBuys') ?? 'InsiderNetBuys',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'compositeScore',
      id: 'compositeScore',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.CompositeScore') ?? 'CompositeScore',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'percentile1Y',
      id: 'percentile1Y',
      size: 100,
      label: () =>
        translator?.translate('gap-finder.sentiment-snapshot.Percentile1Y') ?? 'Percentile1Y',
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
      label: () => translator?.translate('gap-finder.sentiment-snapshot.Raw') ?? 'Raw',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
