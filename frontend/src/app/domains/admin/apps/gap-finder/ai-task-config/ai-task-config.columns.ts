/**
 * @aurora-catalyst-generated
 * @source cliter/gap-finder/ai-task-config.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type GapFinderAiTaskConfig } from '@src/src/app/aurora.types';

export const getAiTaskConfigStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<GapFinderAiTaskConfig>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('gap-finder.ai-task-config.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'task',
      id: 'task',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-task-config.Task') ?? 'Task',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'provider',
      id: 'provider',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-task-config.Provider') ?? 'Provider',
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
      label: () => translator?.translate('gap-finder.ai-task-config.Model') ?? 'Model',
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
      label: () => translator?.translate('gap-finder.ai-task-config.Params') ?? 'Params',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'fallback',
      id: 'fallback',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('gap-finder.ai-task-config.Fallback') ?? 'Fallback',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
