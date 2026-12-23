/**
 * @aurora-catalyst-generated
 * @source blueprint/tools/assistant-conversation.module.yaml
 */
import { auroraRenderComponent, BooleanCell, EnumCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type ToolsAssistantConversation } from '@src/src/app/aurora.types';

export const getAssistantConversationStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<ToolsAssistantConversation>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('tools.assistant-conversation.RowId') ?? 'RowId',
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
        translator?.translate('tools.assistant-conversation.AccountUsername') ?? 'AccountUsername',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'lang',
      id: 'lang',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('tools.assistant-conversation.Lang') ?? 'Lang',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'question',
      id: 'question',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.assistant-conversation.Question') ?? 'Question',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'answer',
      id: 'answer',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.assistant-conversation.Answer') ?? 'Answer',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'coverage',
      id: 'coverage',
      size: 120,
      label: () => translator?.translate('tools.assistant-conversation.Coverage') ?? 'Coverage',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['ANSWERED', 'PARTIAL', 'NOT_FOUND'],
        i18nPrefix: 'tools.assistant-conversation.Coverage',
      },
      exportable: true,
      cell: () =>
        auroraRenderComponent(EnumCell, {
          inputs: { prefix: 'tools.assistant-conversation.Coverage' },
        }),
    },
    {
      accessorKey: 'sentSectionIds',
      id: 'sentSectionIds',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.SentSectionIds') ?? 'SentSectionIds',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'citedSectionIds',
      id: 'citedSectionIds',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.CitedSectionIds') ?? 'CitedSectionIds',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'inputTokens',
      id: 'inputTokens',
      size: 100,
      label: () =>
        translator?.translate('tools.assistant-conversation.InputTokens') ?? 'InputTokens',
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
      label: () =>
        translator?.translate('tools.assistant-conversation.OutputTokens') ?? 'OutputTokens',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'model',
      id: 'model',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('tools.assistant-conversation.Model') ?? 'Model',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'agentVersion',
      id: 'agentVersion',
      size: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.AgentVersion') ?? 'AgentVersion',
      sortable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'modelHosting',
      id: 'modelHosting',
      size: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.ModelHosting') ?? 'ModelHosting',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['HOSTED', 'SELF_HOSTED'],
        i18nPrefix: 'tools.assistant-conversation.ModelHosting',
      },
      exportable: true,
      cell: () =>
        auroraRenderComponent(EnumCell, {
          inputs: { prefix: 'tools.assistant-conversation.ModelHosting' },
        }),
    },
    {
      accessorKey: 'estimatedCost',
      id: 'estimatedCost',
      size: 100,
      label: () =>
        translator?.translate('tools.assistant-conversation.EstimatedCost') ?? 'EstimatedCost',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'offeredActionIds',
      id: 'offeredActionIds',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.OfferedActionIds') ??
        'OfferedActionIds',
      sortable: true,
      filterable: true,
      filter: { type: 'textArray' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'openedActionId',
      id: 'openedActionId',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('tools.assistant-conversation.OpenedActionId') ?? 'OpenedActionId',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isTourCompleted',
      id: 'isTourCompleted',
      size: 100,
      label: () =>
        translator?.translate('tools.assistant-conversation.IsTourCompleted') ?? 'IsTourCompleted',
      sortable: true,
      filterable: true,
      filter: { type: 'boolean' },
      exportable: true,
      cell: () => auroraRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorKey: 'feedback',
      id: 'feedback',
      size: 120,
      label: () => translator?.translate('tools.assistant-conversation.Feedback') ?? 'Feedback',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['USEFUL', 'NOT_USEFUL'],
        i18nPrefix: 'tools.assistant-conversation.Feedback',
      },
      exportable: true,
      cell: () =>
        auroraRenderComponent(EnumCell, {
          inputs: { prefix: 'tools.assistant-conversation.Feedback' },
        }),
    },
    {
      accessorKey: 'feedbackReason',
      id: 'feedbackReason',
      size: 120,
      label: () =>
        translator?.translate('tools.assistant-conversation.FeedbackReason') ?? 'FeedbackReason',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['MISSING_INFO', 'INCORRECT', 'UNCLEAR'],
        i18nPrefix: 'tools.assistant-conversation.FeedbackReason',
      },
      exportable: true,
      cell: () =>
        auroraRenderComponent(EnumCell, {
          inputs: { prefix: 'tools.assistant-conversation.FeedbackReason' },
        }),
    },
  ];
};
