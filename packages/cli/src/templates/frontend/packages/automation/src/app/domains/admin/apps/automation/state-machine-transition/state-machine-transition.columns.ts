/**
 * @aurora-catalyst-generated
 * @source blueprint/automation/state-machine-transition.module.yaml
 */
import { BooleanCell, resolveI18nValue, type DataTableColumnDef } from '@aurora';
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
      filter: { type: 'number' },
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
      filter: { type: 'relation', field: 'machineId' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name in the active language; sorted by the state order because a per-locale jsonb
      // has no text order, and neither searched nor filtered (the server cannot iLike it).
      accessorFn: (row) =>
        resolveI18nValue(
          row.fromState?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.fromState?.translatedLocales,
        ),
      id: 'fromState.sort',
      // #endregion
      size: 220,
      minSize: 140,
      relation: { association: 'fromState' },
      label: () =>
        translator?.translate('automation.state-machine-transition.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
    {
      // #region customizations
      // Name in the active language; sorted by the state order because a per-locale jsonb
      // has no text order, and neither searched nor filtered (the server cannot iLike it).
      accessorFn: (row) =>
        resolveI18nValue(
          row.toState?.nameI18n as Record<string, string> | undefined,
          translator?.getActiveLang(),
          row.toState?.translatedLocales,
        ),
      id: 'toState.sort',
      // #endregion
      size: 220,
      minSize: 140,
      relation: { association: 'toState' },
      label: () =>
        translator?.translate('automation.state-machine-transition.StateMachineState') ??
        'StateMachineState',
      sortable: true,
      searchable: false,
      filterable: false,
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
      filter: { type: 'boolean' },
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
      filter: { type: 'text' },
      exportable: true,
      cell: (info) => `${info.getValue<string>() ?? ''}`,
    },
  ];
};
