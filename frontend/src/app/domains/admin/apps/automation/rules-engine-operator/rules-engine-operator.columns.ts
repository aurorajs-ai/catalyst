/**
 * @aurora-catalyst-generated
 * @source cliter/automation/rules-engine-operator.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationRulesEngineOperator } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getRulesEngineOperatorStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationRulesEngineOperator>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.rules-engine-operator.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'code',
      id: 'code',
      size: 200,
      minSize: 120,
      label: () => translator?.translate('automation.rules-engine-operator.Code') ?? 'Code',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'label',
      id: 'label',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('automation.rules-engine-operator.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'requiresValue',
      id: 'requiresValue',
      size: 100,
      label: () =>
        translator?.translate('automation.rules-engine-operator.RequiresValue') ?? 'RequiresValue',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
