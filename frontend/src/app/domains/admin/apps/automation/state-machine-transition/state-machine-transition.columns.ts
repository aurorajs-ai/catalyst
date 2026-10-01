/**
 * @aurora-catalyst-generated
 * @source cliter/automation/state-machine-transition.aurora.yaml
 */
import { BooleanCell, type DataTableColumnDef } from '@aurora';
import { TranslocoService } from '@jsverse/transloco';
import { type AutomationStateMachineTransition } from '@src/src/app/aurora.types';
import { flexRenderComponent } from '@tanstack/angular-table';

export const getStateMachineTransitionStandaloneColumns = (properties?: {
  translator?: TranslocoService;
}): DataTableColumnDef<AutomationStateMachineTransition>[] => {
  const { translator = null } = properties ?? {};

  return [
    {
      accessorKey: 'rowId',
      id: 'rowId',
      size: 100,
      label: () => translator?.translate('automation.state-machine-transition.RowId') ?? 'RowId',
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
        translator?.translate('automation.state-machine-transition.StateMachineMachine') ??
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
        translator?.translate('automation.state-machine-transition.StateMachineState') ??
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
        translator?.translate('automation.state-machine-transition.StateMachineState') ??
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
        translator?.translate('automation.state-machine-transition.IsAutomatic') ?? 'IsAutomatic',
      sortable: true,
      filterable: true,
      exportable: true,
      cell: () => flexRenderComponent(BooleanCell, { inputs: {} }),
    },
    {
      accessorFn: (row) =>
        (row.roles ?? [])
          .map((role) => role?.name)
          .filter(Boolean)
          .join(', '),
      id: 'roles.name',
      size: 220,
      minSize: 140,
      relation: { association: 'roles' },
      label: () => translator?.translate('automation.state-machine-transition.Roles') ?? 'Roles',
      header: () => translator?.translate('automation.state-machine-transition.Roles') ?? 'Roles',
      searchable: true,
      filterable: true,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
