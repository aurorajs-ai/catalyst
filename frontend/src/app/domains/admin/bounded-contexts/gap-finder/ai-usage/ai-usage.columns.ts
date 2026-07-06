/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-usage.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderAiUsage } from '@src/src/app/aurora.types';

export const getAiUsageStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderAiUsage>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-usage.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'calledAt',
      id: 'calledAt',
      size: 140,
      label: () => translator?.translate('gap-finder.ai-usage.CalledAt') ?? 'CalledAt',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'provider',
      id: 'provider',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-usage.Provider') ?? 'Provider',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'model',
      id: 'model',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('gap-finder.ai-usage.Model') ?? 'Model',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'task',
      id: 'task',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-usage.Task') ?? 'Task',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inputTokens',
      id: 'inputTokens',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-usage.InputTokens') ?? 'InputTokens',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'outputTokens',
      id: 'outputTokens',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-usage.OutputTokens') ?? 'OutputTokens',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'cachedTokens',
      id: 'cachedTokens',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-usage.CachedTokens') ?? 'CachedTokens',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'costUsd',
      id: 'costUsd',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-usage.CostUsd') ?? 'CostUsd',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.studyRun?.ticker ?? '',
      id: 'studyRun.ticker',
      size: 220,
      minSize: 140,
      relation: { association: 'studyRun' },
      label: () => translator?.translate('gap-finder.ai-usage.StudyRun') ?? 'StudyRun',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'promptVersion',
      id: 'promptVersion',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-usage.PromptVersion') ?? 'PromptVersion',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
