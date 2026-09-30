/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-history.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationStateMachineHistory } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getStateMachineHistoryStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationStateMachineHistory>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.state-machine-history.RowId') ?? 'RowId',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.machine?.label ?? '',
      id: 'machine.label',
      size: 220,
      minSize: 140,
      relation: { association: 'machine' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineMachine') ??
        'StateMachineMachine',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.fromState?.name ?? '',
      id: 'fromState.name',
      size: 220,
      minSize: 140,
      relation: { association: 'fromState' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorFn: (row) => row.toState?.name ?? '',
      id: 'toState.name',
      size: 220,
      minSize: 140,
      relation: { association: 'toState' },
      label: () =>
        translator?.translate('automation.state-machine-history.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      accessorKey: 'isAutomatic',
      id: 'isAutomatic',
      size: 100,
      label: () =>
        translator?.translate('automation.state-machine-history.IsAutomatic') ?? 'IsAutomatic',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
  ];
};
