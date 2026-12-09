/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-usage.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsAssistantUsage } from '@src/src/app/aurora.types';

export const getAssistantUsageStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsAssistantUsage>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.assistant-usage.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'accountUsername',
      id: 'accountUsername',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('tools.assistant-usage.AccountUsername') ?? 'AccountUsername',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'period',
      id: 'period',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.assistant-usage.Period') ?? 'Period',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inputTokens',
      id: 'inputTokens',
      size: 100,
      label: () => translator?.translate('tools.assistant-usage.InputTokens') ?? 'InputTokens',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'outputTokens',
      id: 'outputTokens',
      size: 100,
      label: () => translator?.translate('tools.assistant-usage.OutputTokens') ?? 'OutputTokens',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
