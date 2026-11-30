/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-machine.module.yaml
 */
import { type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationStateMachineMachine } from '@src/src/app/aurora.types';

export const getStateMachineMachineStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationStateMachineMachine>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.state-machine-machine.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      filter: { type: 'number' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'entityType',
      id: 'entityType',
      size: 300,
      minSize: 160,
      label: () =>
        translator?.translate('automation.state-machine-machine.EntityType') ?? 'EntityType',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'field',
      id: 'field',
      size: 300,
      minSize: 160,
      label: () => translator?.translate('automation.state-machine-machine.Field') ?? 'Field',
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
      label: () => translator?.translate('automation.state-machine-machine.Label') ?? 'Label',
      sortable: true,
      searchable: true,
      filterable: true,
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
