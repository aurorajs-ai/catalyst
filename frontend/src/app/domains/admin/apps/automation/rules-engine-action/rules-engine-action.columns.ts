/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-action.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineAction } from '@src/src/app/aurora.types';

export const getRulesEngineActionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineAction>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.rules-engine-action.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.rule?.name ?? '',
      id: 'rule.name',
      size: 220,
      minSize: 140,
      relation: { association: 'rule' },
      label: () =>
        translator?.translate('automation.rules-engine-action.RulesEngineRule') ??
        'RulesEngineRule',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.actionType?.label ?? '',
      id: 'actionType.label',
      size: 220,
      minSize: 140,
      relation: { association: 'actionType' },
      label: () =>
        translator?.translate('automation.rules-engine-action.RulesEngineActionType') ??
        'RulesEngineActionType',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'parameters',
      id: 'parameters',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('automation.rules-engine-action.Parameters') ?? 'Parameters',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'sort',
      id: 'sort',
      size: 100,
      label: () => translator?.translate('automation.rules-engine-action.Sort') ?? 'Sort',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getRulesEngineActionEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineAction>[] =>
  getRulesEngineActionStandaloneColumns(properties).filter((c) => c.id !== 'rule.name');
