/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage-policy.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsAssistantUsagePolicy } from '@src/src/app/aurora.types';

export const getAssistantUsagePolicyStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsAssistantUsagePolicy>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.assistant-usage-policy.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.role?.name ?? '',
      id: 'role.name',
      size: 220,
      minSize: 140,
      relation: { association: 'role' },
      label: () => translator?.translate('tools.assistant-usage-policy.Role') ?? 'Role',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'relation', field: 'roleId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'monthlyTokenLimit',
      id: 'monthlyTokenLimit',
      size: 100,
      label: () =>
        translator?.translate('tools.assistant-usage-policy.MonthlyTokenLimit') ??
        'MonthlyTokenLimit',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
