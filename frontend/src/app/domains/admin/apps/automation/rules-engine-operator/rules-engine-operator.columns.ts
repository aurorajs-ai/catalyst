/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/rules-engine-operator.module.yaml
 */
import { EnumCell, type DataTableColumnDef } from '@aurora';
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
      filter: { type: 'number' },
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
      filter: { type: 'text' },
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
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'valueKind',
      id: 'valueKind',
      size: 120,
      label: () =>
        translator?.translate('automation.rules-engine-operator.ValueKind') ?? 'ValueKind',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enum',
        options: ['NONE', 'SINGLE', 'LIST'],
        i18nPrefix: 'automation.rules-engine-operator.ValueKind',
      },
      exportable: true,
      cell: () =>
        flexRenderComponent(EnumCell, {
          inputs: { prefix: 'automation.rules-engine-operator.ValueKind' },
        }),
    },
    {
      accessorKey: 'valueTypes',
      id: 'valueTypes',
      size: 200,
      minSize: 120,
      label: () =>
        translator?.translate('automation.rules-engine-operator.ValueTypes') ?? 'Value types',
      sortable: true,
      filterable: true,
      filter: {
        type: 'enumArray',
        options: ['TEXT', 'NUMBER', 'OPTIONS', 'REFERENCE', 'BOOLEAN'],
        i18nPrefix: 'automation.rules-engine-operator.ValueTypes',
      },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
