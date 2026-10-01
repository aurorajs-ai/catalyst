/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-condition.aurora.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineCondition } from '@src/src/app/aurora.types';

export const getRulesEngineConditionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineCondition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.rules-engine-condition.RowId') ?? 'RowId',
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
        translator?.translate('automation.rules-engine-condition.RulesEngineRule') ??
        'RulesEngineRule',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.field?.label ?? '',
      id: 'field.label',
      size: 220,
      minSize: 140,
      relation: { association: 'field' },
      label: () =>
        translator?.translate('automation.rules-engine-condition.RulesEngineField') ??
        'RulesEngineField',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.operator?.label ?? '',
      id: 'operator.label',
      size: 220,
      minSize: 140,
      relation: { association: 'operator' },
      label: () =>
        translator?.translate('automation.rules-engine-condition.RulesEngineOperator') ??
        'RulesEngineOperator',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'value',
      id: 'value',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('automation.rules-engine-condition.Value') ?? 'Value',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};

export const getRulesEngineConditionEmbedColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineCondition>[] =>
  getRulesEngineConditionStandaloneColumns(properties).filter((c) => c.id !== 'rule.name');
