/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/agent.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsAgent } from '@src/src/app/aurora.types';

export const getAgentStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsAgent>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.agent.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.agent.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'boundedContext',
      id: 'boundedContext',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.agent.BoundedContext') ?? 'BoundedContext',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'threshold',
      id: 'threshold',
      size: 200,
      label: () => translator?.translate('tools.agent.Threshold') ?? 'Threshold',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'monthlyTokenLimit',
      id: 'monthlyTokenLimit',
      size: 230,
      label: () => translator?.translate('tools.agent.MonthlyTokenLimit') ?? 'MonthlyTokenLimit',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) =>
        `${info.getValue<number | null>() ?? translator?.translate('tools.agent.NoLimit') ?? ''}`,
    },
  ];
};
